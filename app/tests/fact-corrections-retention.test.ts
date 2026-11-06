import assert from 'node:assert/strict'
import { test } from 'node:test'
import fs from 'node:fs'
import pg from 'pg'
import {
  purgeDealtFactCorrections,
  maybePurgeFactCorrections,
  _resetFactCorrectionPurgeClock,
} from '../src/lib/factCorrections.ts'
import { deleteAccount } from '../src/lib/account.ts'

test('purge rejects a retention under 1 month', async () => {
  await assert.rejects(purgeDealtFactCorrections({ async query() { return { rowCount: 0 } } }, 0), /at least 1/)
})

test('purge rejects NaN and negative retention months', async () => {
  const db = { async query() { return { rowCount: 0 } } }
  await assert.rejects(purgeDealtFactCorrections(db, Number.NaN), /at least 1/)
  await assert.rejects(purgeDealtFactCorrections(db, -1), /at least 1/)
  await assert.rejects(purgeDealtFactCorrections(db, -12), /at least 1/)
})

test('maybePurge runs at most once a day', async () => {
  _resetFactCorrectionPurgeClock()
  const calls: unknown[] = []
  const db = { async query(sql: string, a?: unknown[]) { calls.push([sql, a]); return { rowCount: 0 } } }
  const now = Date.parse('2026-11-06T12:00:00Z')
  await maybePurgeFactCorrections(db, now)
  await maybePurgeFactCorrections(db, now + 1000)
  assert.equal(calls.length, 1)
  await maybePurgeFactCorrections(db, now + 24 * 3600_000 + 1)
  assert.equal(calls.length, 2)
  _resetFactCorrectionPurgeClock()
})

const url = process.env.DATABASE_URL || (fs.existsSync('.env') ? fs.readFileSync('.env', 'utf8').match(/DATABASE_URL=(.*)/)?.[1] : undefined)

test('purge deletes old dealt-with rows; keeps recent and pending', { skip: !url }, async () => {
  const pool = new pg.Pool({ connectionString: url })
  const ids: number[] = []
  try {
    const q = (s: string, a: unknown[] = []) => pool.query(s, a)
    // Column must exist (migration applied on the test site).
    assert.ok((await q(`SELECT 1 FROM information_schema.columns WHERE table_name='fact_corrections' AND column_name='dealt_at'`)).rows.length, 'dealt_at column missing — run migrations')
    const user = (await q(`SELECT id FROM users ORDER BY id LIMIT 1`)).rows[0]?.id
    const fact = (await q(`SELECT id FROM facts ORDER BY id LIMIT 1`)).rows[0]?.id
    assert.ok(user && fact, 'need a user and a fact fixture')
    const ins = async (status: string, dealtAt: string | null, note: string) => {
      const id = (await q(
        `INSERT INTO fact_corrections (fact_id, user_id, note, status, dealt_at, from_minor, updated_at, created_at)
         VALUES ($1,$2,$3,$4,$5,false,now(),now()) RETURNING id`,
        [fact, user, note, status, dealtAt],
      )).rows[0].id
      ids.push(id)
      return id
    }
    const old = await ins('rejected', '2024-01-01T00:00:00Z', 'EXAMPLE retention old rejected')
    const oldLead = await ins('used_as_lead', '2024-06-01T00:00:00Z', 'EXAMPLE retention old lead')
    const recent = await ins('rejected', new Date().toISOString(), 'EXAMPLE retention recent rejected')
    const pending = await ins('pending', null, 'EXAMPLE retention pending')
    const n = await purgeDealtFactCorrections(pool as any, 12, Date.parse('2026-11-06T12:00:00Z'))
    assert.ok(n >= 2, `expected at least the two old fixtures deleted, got ${n}`)
    assert.equal((await q('SELECT count(*)::int n FROM fact_corrections WHERE id=$1', [old])).rows[0].n, 0)
    assert.equal((await q('SELECT count(*)::int n FROM fact_corrections WHERE id=$1', [oldLead])).rows[0].n, 0)
    assert.equal((await q('SELECT count(*)::int n FROM fact_corrections WHERE id=$1', [recent])).rows[0].n, 1, 'recent dealt-with kept')
    assert.equal((await q('SELECT count(*)::int n FROM fact_corrections WHERE id=$1', [pending])).rows[0].n, 1, 'pending kept')
  } finally {
    if (ids.length) await pool.query('DELETE FROM fact_corrections WHERE id = any($1)', [ids]).catch(() => {})
    await pool.query(`DELETE FROM fact_corrections WHERE note LIKE 'EXAMPLE retention%'`).catch(() => {})
    await pool.end()
  }
})

test('account deletion removes that member’s fact suggestions', { skip: !url }, async () => {
  const pool = new pg.Pool({ connectionString: url })
  try {
    const q = (s: string, a: unknown[] = []) => pool.query(s, a)
    const email = `example-fc-ret-${Date.now()}@example.test`
    const uid = (await q(
      `INSERT INTO users (email, display_name, age_band, status, updated_at, created_at)
       VALUES ($1,'EXAMPLE fc ret','18+','active',now(),now()) RETURNING id`, [email],
    )).rows[0].id
    await q(`INSERT INTO users_roles ("order", parent_id, value) VALUES (1,$1,'member')`, [uid])
    const fact = (await q(`SELECT id FROM facts ORDER BY id LIMIT 1`)).rows[0].id
    const cid = (await q(
      `INSERT INTO fact_corrections (fact_id, user_id, note, status, from_minor, updated_at, created_at)
       VALUES ($1,$2,'EXAMPLE fc ret pending','pending',false,now(),now()) RETURNING id`,
      [fact, uid],
    )).rows[0].id
    const s = await deleteAccount(pool as any, uid)
    assert.equal(s.correctionsDeleted, 1)
    assert.equal((await q('SELECT count(*)::int n FROM fact_corrections WHERE id=$1', [cid])).rows[0].n, 0)
    assert.equal((await q('SELECT count(*)::int n FROM users WHERE id=$1', [uid])).rows[0].n, 0)
  } finally {
    const fx = (await pool.query(`SELECT id FROM users WHERE email ~ '^example-fc-ret-[0-9]+@example\\.test$'`)).rows.map((r) => r.id)
    if (fx.length) {
      await pool.query('DELETE FROM fact_corrections WHERE user_id = any($1)', [fx])
      await pool.query(`DELETE FROM moderation_log WHERE target_collection='users' AND target_id = any($1)`, [fx.map(String)])
      await pool.query('DELETE FROM users_roles WHERE parent_id = any($1)', [fx])
      await pool.query('DELETE FROM users WHERE id = any($1)', [fx])
    }
    await pool.query(`DELETE FROM fact_corrections WHERE note LIKE 'EXAMPLE fc ret%'`).catch(() => {})
    await pool.end()
  }
})
