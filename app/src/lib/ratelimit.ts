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

let current: LimitStore | null = null
export const setLimitStore = (s: LimitStore) => { current = s }
async function store(): Promise<LimitStore> {
  if (current) return current
  const { db } = await import('./payload')
  current = pgStore(((await db()).db as any).pool as Pool)
  return current
}
export async function limit(key: string, max: number, windowSec: number, now = Date.now()) {
  return (await store()).hit(key, max, windowSec, now)
}

/** Trust ONLY the configured client-IP header (default CF-Connecting-IP, set by Cloudflare).
 *  X-Forwarded-For etc. are ignored because clients can forge them. Missing header => shared 'unknown' bucket. */
export const clientIpHeader = () => (process.env.TBI_CLIENT_IP_HEADER || 'cf-connecting-ip').toLowerCase()
export const clientIp = (h: Headers, header = clientIpHeader()) => {
  const v = (h.get(header) || '').split(',')[0].trim()
  return /^[0-9a-fA-F:.]{2,45}$/.test(v) ? v : 'unknown'
}
