import assert from 'node:assert/strict'
import { test } from 'node:test'
import fs from 'node:fs'
import pg from 'pg'
import { exportAccount, deleteAccount } from '../src/lib/account.ts'
const url = process.env.DATABASE_URL || (fs.existsSync('.env') ? fs.readFileSync('.env', 'utf8').match(/DATABASE_URL=(.*)/)?.[1] : undefined)
test('export then delete a member (fixture, rolled into real local DB then removed)', { skip: !url }, async () => {
  const pool = new pg.Pool({ connectionString: url })
  const created: number[] = [], anonIds: number[] = []
  try {
    const q = (s: string, a: unknown[] = []) => pool.query(s, a)
    const email = `example-acct-${Date.now()}@example.test`
    const uid = (await q(`INSERT INTO users (email, display_name, age_band, status, updated_at, created_at) VALUES ($1,'EXAMPLE acct','18+','active',now(),now()) RETURNING id`, [email])).rows[0].id; created.push(uid)
    await q(`INSERT INTO users_roles ("order", parent_id, value) VALUES (1,$1,'member')`, [uid])
    const other = (await q(`INSERT INTO users (email, display_name, age_band, status, updated_at, created_at) VALUES ($1,'EXAMPLE other','18+','active',now(),now()) RETURNING id`, ['x' + email])).rows[0].id
    const idea = (await q(`SELECT id FROM ideas ORDER BY id LIMIT 1`)).rows[0].id
    await q(`INSERT INTO votes (user_id, idea_id, updated_at, created_at) VALUES ($1,$2,now(),now())`, [uid, idea])
    const c1 = (await q(`INSERT INTO comments (user_id, idea_id, author_name, body, status, updated_at, created_at) VALUES ($1,$2,'EXAMPLE acct','EXAMPLE lonely','published',now(),now()) RETURNING id`, [uid, idea])).rows[0].id
    const c2 = (await q(`INSERT INTO comments (user_id, idea_id, author_name, body, status, updated_at, created_at) VALUES ($1,$2,'EXAMPLE acct','EXAMPLE replied-to','published',now(),now()) RETURNING id`, [uid, idea])).rows[0].id; anonIds.push(c2)
    const reply = (await q(`INSERT INTO comments (user_id, idea_id, parent_id, author_name, body, status, updated_at, created_at) VALUES ($1,$2,$3,'EXAMPLE other','EXAMPLE reply','published',now(),now()) RETURNING id`, [other, idea, c2])).rows[0].id
    const ex = await exportAccount(pool as any, uid)
    assert.equal(ex!.account.email, email); assert.equal(ex!.votes.length, 1); assert.equal(ex!.comments.length, 2)
    assert.ok(!('hash' in ex!.account) && !('salt' in ex!.account), 'no secrets in export')
    const s = await deleteAccount(pool as any, uid)
    assert.deepEqual([s.votes, s.commentsDeleted, s.commentsAnonymised], [1, 1, 1])
    assert.equal((await q('SELECT count(*)::int n FROM users WHERE id=$1', [uid])).rows[0].n, 0)
    assert.equal((await q('SELECT count(*)::int n FROM comments WHERE id=$1', [c1])).rows[0].n, 0)
    const anon = (await q('SELECT user_id, author_name, body FROM comments WHERE id=$1', [c2])).rows[0]
    assert.equal(anon.user_id, null); assert.equal(anon.author_name, 'Former member'); assert.doesNotMatch(anon.body, /replied-to/)
    assert.equal((await q('SELECT parent_id FROM comments WHERE id=$1', [reply])).rows[0].parent_id, c2, 'reply thread kept')
  } finally {
    // always remove this test's fixtures, even when an assertion failed (N3)
    const fx = (await pool.query(`SELECT id FROM users WHERE email ~ '^x?example-acct-[0-9]+@example\\.test$'`)).rows.map((r) => r.id)
    await pool.query('DELETE FROM votes WHERE user_id = any($1)', [fx])
    await pool.query('UPDATE comments SET parent_id = NULL WHERE parent_id IN (SELECT id FROM comments WHERE user_id = any($1))', [fx])
    await pool.query('DELETE FROM comments WHERE user_id = any($1)', [fx])
    await pool.query(`DELETE FROM moderation_log WHERE target_collection='users' AND target_id = any($1)`, [[...fx.map(String), ...created.map(String)]])
    await pool.query('DELETE FROM users_roles WHERE parent_id = any($1)', [fx]); await pool.query('DELETE FROM users WHERE id = any($1)', [fx])
    for (const id of anonIds) await pool.query('DELETE FROM comments WHERE id = $1 OR parent_id = $1', [id])
    await pool.end()
  }
})
test('staff accounts cannot self-delete', { skip: !url }, async () => {
  const pool = new pg.Pool({ connectionString: url })
  try {
    const admin = (await pool.query(`SELECT parent_id id FROM users_roles WHERE value='admin' LIMIT 1`)).rows[0].id
    await assert.rejects(deleteAccount(pool as any, admin), /another admin/)
  } finally { await pool.end() }
})
