import assert from 'node:assert/strict'
import { test } from 'node:test'
import fs from 'node:fs'
import pg from 'pg'
import { pgStore, clientIp } from '../src/lib/ratelimit.ts'

test('client IP: only the configured header is trusted', () => {
  const h = new Headers({ 'x-forwarded-for': '6.6.6.6', 'cf-connecting-ip': '1.2.3.4' })
  assert.equal(clientIp(h, 'cf-connecting-ip'), '1.2.3.4')
  assert.equal(clientIp(new Headers({ 'x-forwarded-for': '6.6.6.6' }), 'cf-connecting-ip'), 'unknown')
  assert.equal(clientIp(new Headers({ 'cf-connecting-ip': '<script>' }), 'cf-connecting-ip'), 'unknown')
  assert.equal(clientIp(new Headers({ 'cf-connecting-ip': '2001:db8::1' }), 'cf-connecting-ip'), '2001:db8::1')
})

const url = process.env.DATABASE_URL || (fs.existsSync('.env') ? fs.readFileSync('.env', 'utf8').match(/DATABASE_URL=(.*)/)?.[1] : undefined)
test('Postgres store: shared, atomic under concurrency, window expires', { skip: !url }, async () => {
  const pool = new pg.Pool({ connectionString: url })
  try {
    const s = pgStore(pool as any), key = `test:${Date.now()}:${Math.random()}`, now = Date.now()
    const results = await Promise.all(Array.from({ length: 20 }, () => s.hit(key, 7, 60, now)))
    assert.equal(results.filter(Boolean).length, 7)
    const other = pgStore(pool as any) // a second "process" sees the same counts
    assert.equal(await other.hit(key, 7, 60, now), false)
    assert.equal(await other.hit(key, 7, 60, now + 61000), true)
    await pool.query('DELETE FROM rate_limit_events WHERE key = $1', [key])
  } finally { await pool.end() }
})
import { pruneRateLimits, maybePrune } from '../src/lib/ratelimit.ts'
test('scheduled prune deletes only events older than 24h and runs at most hourly', async () => {
  const calls: any[] = []
  const db = { async query(sql: string, a?: unknown[]) { calls.push([sql, a]); return { rowCount: 3 } } }
  const now = Date.parse('2026-11-01T12:00:00Z')
  assert.equal(await pruneRateLimits(db, 24 * 3600, now), 3)
  assert.equal((calls[0][1][0] as Date).toISOString(), '2026-10-31T12:00:00.000Z')
  await assert.rejects(pruneRateLimits(db, 60, now), /longest window/)
  calls.length = 0
  await maybePrune(db, now); await maybePrune(db, now + 1000); assert.equal(calls.length, 1)
  await maybePrune(db, now + 3600_001); assert.equal(calls.length, 2)
})
