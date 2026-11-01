import assert from 'node:assert/strict'
import { test } from 'node:test'
import fs from 'node:fs'
import pg from 'pg'
import { exportAccount, deleteAccount } from '../src/lib/account.ts'
const url = process.env.DATABASE_URL || (fs.existsSync('.env') ? fs.readFileSync('.env', 'utf8').match(/DATABASE_URL=(.*)/)?.[1] : undefined)
test('export then delete a member (fixture, rolled into real local DB then removed)', { skip: !url }, async () => {
  const pool = new pg.Pool({ connectionString: url })
  try {
    const q = (s: string, a: unknown[] = []) => pool.query(s, a)
    const email = `example-acct-${Date.now()}@example.test`
    const uid = (await q(`INSERT INTO users (email, display_name, age_band, status, updated_at, created_at) VALUES ($1,'EXAMPLE acct','18+','active',now(),now()) RETURNING id`, [email])).rows[0].id
    await q(`INSERT INTO users_roles ("order", parent_id, value) VALUES (1,$1,'member')`, [uid])
    const other = (await q(`INSERT INTO users (email, display_name, age_band, status, updated_at, created_at) VALUES ($1,'EXAMPLE other','18+','active',now(),now()) RETURNING id`, ['x' + email])).rows[0].id
    const idea = (await q(`SELECT id FROM ideas ORDER BY id LIMIT 1`)).rows[0].id
    await q(`INSERT INTO votes (user_id, idea_id, updated_at, created_at) VALUES ($1,$2,now(),now())`, [uid, idea])
    const c1 = (await q(`INSERT INTO comments (user_id, idea_id, author_name, body, status, updated_at, created_at) VALUES ($1,$2,'EXAMPLE acct','EXAMPLE lonely','published',now(),now()) RETURNING id`, [uid, idea])).rows[0].id
    const c2 = (await q(`INSERT INTO comments (user_id, idea_id, author_name, body, status, updated_at, created_at) VALUES ($1,$2,'EXAMPLE acct','EXAMPLE replied-to','published',now(),now()) RETURNING id`, [uid, idea])).rows[0].id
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
    await q('DELETE FROM comments WHERE id = any($1)', [[c2, reply]]); await q('DELETE FROM users WHERE id=$1', [other])
    await q(`DELETE FROM moderation_log WHERE target_collection='users' AND target_id=$1`, [String(uid)])
  } finally { await pool.end() }
})
test('staff accounts cannot self-delete', { skip: !url }, async () => {
  const pool = new pg.Pool({ connectionString: url })
  try {
    const admin = (await pool.query(`SELECT parent_id id FROM users_roles WHERE value='admin' LIMIT 1`)).rows[0].id
    await assert.rejects(deleteAccount(pool as any, admin), /another admin/)
  } finally { await pool.end() }
})
