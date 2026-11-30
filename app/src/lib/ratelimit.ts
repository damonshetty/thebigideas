import { isAzureAppService } from './dbPool'
/** Sliding-window rate limiter with pluggable store. Production/local server: Postgres (shared across processes). Tests: memory. */
export interface LimitStore { hit(key: string, max: number, windowSec: number, now: number): Promise<boolean> }

export function memoryStore(): LimitStore {
  const m = new Map<string, number[]>()
  return { async hit(key, max, windowSec, now) {
    const arr = (m.get(key) ?? []).filter((t) => now - t < windowSec * 1000)
    if (arr.length >= max) { m.set(key, arr); return false }
    arr.push(now); m.set(key, arr); return true
  } }
}

type Pool = { connect(): Promise<{ query(sql: string, args?: unknown[]): Promise<{ rows: any[] }>; release(): void }> }
/** Table rate_limit_events is created by migration. Per-key advisory lock makes check+insert atomic. */
export function pgStore(pool: Pool): LimitStore {
  return { async hit(key, max, windowSec, now) {
    const c = await pool.connect()
    try {
      await c.query('BEGIN')
      await c.query('SELECT pg_advisory_xact_lock(hashtext($1))', [key])
      const since = new Date(now - windowSec * 1000)
      await c.query('DELETE FROM rate_limit_events WHERE key = $1 AND at < $2', [key, since])
      const n = Number((await c.query('SELECT count(*)::int AS n FROM rate_limit_events WHERE key = $1', [key])).rows[0].n)
      if (n >= max) { await c.query('COMMIT'); return false }
      await c.query('INSERT INTO rate_limit_events (key, at) VALUES ($1, $2)', [key, new Date(now)])
      await c.query('COMMIT'); return true
    } catch (e) { await c.query('ROLLBACK').catch(() => {}); throw e } finally { c.release() }
  } }
}

/** Longest window in use (siteConfig limits are 1 hour; hit throttle 10 min). Anything older is dead weight. */
export const PRUNE_AFTER_SEC = 24 * 3600
type Q = { query(sql: string, args?: unknown[]): Promise<{ rowCount?: number | null }> }
/** Scheduled clean-up of idle keys: deletes events older than `maxAgeSec` for ALL keys (pgStore only trims the key it checks). */
export async function pruneRateLimits(db: Q, maxAgeSec = PRUNE_AFTER_SEC, now = Date.now()) {
  if (maxAgeSec < 3600) throw new Error('maxAgeSec must be at least the longest window (1 hour)')
  const r = await db.query('DELETE FROM rate_limit_events WHERE at < $1', [new Date(now - maxAgeSec * 1000)])
  return r.rowCount ?? 0
}
let lastPrune = 0
/** In-process schedule: at most once an hour per server process, piggy-backed on normal traffic (no extra timers). */
export async function maybePrune(db: Q, now = Date.now(), everyMs = 3600_000) {
  if (now - lastPrune < everyMs) return null
  lastPrune = now
  return pruneRateLimits(db, PRUNE_AFTER_SEC, now).catch(() => null)
}
let current: LimitStore | null = null, pgCurrent: LimitStore | null = null
export const setLimitStore = (s: LimitStore) => { current = s }
async function store(): Promise<LimitStore> {
  if (current) return current
  const { db } = await import('./payload')
  current = pgCurrent = pgStore(((await db()).db as any).pool as Pool)
  return current
}
export async function limit(key: string, max: number, windowSec: number, now = Date.now()) {
  const st = await store()
  if (st === pgCurrent) {
    const { db } = await import('./payload')
    const pool = ((await db()).db as any).pool
    void maybePrune(pool, now)
    // Daily fact-correction retention purge (test site; no separate routine).
    const { maybePurgeFactCorrections } = await import('./factCorrections')
    void maybePurgeFactCorrections(pool, now)
  }
  return st.hit(key, max, windowSec, now)
}

/** Trust ONLY the configured client-IP header.
 *  Default is CF-Connecting-IP, which Cloudflare sets and a visitor cannot forge.
 *  On Vercel or Azure App Service set TBI_CLIENT_IP_HEADER=x-forwarded-for.
 *  Vercel overwrites that header, so the first (leftmost) address is the visitor.
 *  App Service appends the connecting client IP, so a visitor can prepend a fake
 *  address; on Azure we keep the rightmost hop, which is the one Azure set.
 *  A missing or malformed value shares the 'unknown' bucket. */
export const clientIpHeader = () => (process.env.TBI_CLIENT_IP_HEADER || 'cf-connecting-ip').toLowerCase()
export const clientIp = (h: Headers, header = clientIpHeader(), env: Record<string, string | undefined> = process.env) => {
  const parts = (h.get(header) || '').split(',').map((s) => s.trim()).filter(Boolean)
  const v = (isAzureAppService(env) ? parts.at(-1) : parts[0]) || ''
  return /^[0-9a-fA-F:.]{2,45}$/.test(v) ? v : 'unknown'
}
