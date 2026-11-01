import assert from 'node:assert/strict'
import { test } from 'node:test'
import fs from 'node:fs'
import pg from 'pg'
// @ts-ignore plain JS module
import { assertSafe, cleanupTestData } from '../scripts/test-cleanup.mjs'
const url = fs.existsSync('.env') ? fs.readFileSync('.env', 'utf8').match(/DATABASE_URL=(.*)/)?.[1] : undefined
test('cleanup refuses production and remote databases', () => {
  assert.throws(() => assertSafe('postgres://u@localhost/db', { NODE_ENV: 'production' }), /production/)
  assert.throws(() => assertSafe('postgres://u@db.example.com/db', {}), /non-local/)
  assert.doesNotThrow(() => assertSafe('postgres://u@localhost:5544/db', {}))
})
test('cleanup removes only test-tagged rows (N2/N3)', { skip: !url }, async () => {
  const c = new pg.Client({ connectionString: url }); await c.connect()
  try {
    const em = `example-acct-${Date.now()}@example.test`
    const uid = (await c.query(`INSERT INTO users (email, display_name, age_band, status, updated_at, created_at) VALUES ($1,'EXAMPLE acct','18+','active',now(),now()) RETURNING id`, [em])).rows[0].id
    const idea = (await c.query('SELECT id FROM ideas ORDER BY id LIMIT 1')).rows[0].id
    const cm = (await c.query(`INSERT INTO comments (user_id, idea_id, author_name, body, status, updated_at, created_at) VALUES ($1,$2,'EXAMPLE','EXAMPLE leftover','published',now(),now()) RETURNING id`, [uid, idea])).rows[0].id
    await c.query(`INSERT INTO votes (user_id, idea_id, updated_at, created_at) VALUES ($1,$2,now(),now())`, [uid, idea])
    await c.query(`INSERT INTO moderation_log (target_collection, target_id, action, updated_at, created_at) VALUES ('comments',$1,'EXAMPLE test',now(),now())`, [String(cm)])
    const keep = (await c.query(`INSERT INTO moderation_log (target_collection, target_id, action, updated_at, created_at) VALUES ('ideas','999999','unrelated real-looking log row',now(),now()) RETURNING id`)).rows[0].id
    await c.query(`INSERT INTO rate_limit_events (key, at) VALUES ('report:10.0.0.7', now()), ('report:203.0.113.5', now())`)
    await cleanupTestData(c, url)
    assert.equal((await c.query('SELECT count(*)::int n FROM users WHERE id=$1', [uid])).rows[0].n, 0)
    assert.equal((await c.query('SELECT count(*)::int n FROM comments WHERE id=$1', [cm])).rows[0].n, 0)
    assert.equal((await c.query("SELECT count(*)::int n FROM moderation_log WHERE target_collection='comments' AND target_id=$1", [String(cm)])).rows[0].n, 0)
    assert.equal((await c.query('SELECT count(*)::int n FROM moderation_log WHERE id=$1', [keep])).rows[0].n, 1, 'unrelated audit row kept')
    assert.equal((await c.query("SELECT count(*)::int n FROM rate_limit_events WHERE key='report:203.0.113.5'")).rows[0].n, 1, 'non-test key kept')
    await c.query('DELETE FROM moderation_log WHERE id=$1', [keep]); await c.query("DELETE FROM rate_limit_events WHERE key='report:203.0.113.5'")
  } finally { await c.end() }
})
test('e2e safety: needs E2E_ALLOW=1, the local DB port 5544 and the local app on 3210', () => {
  const o = { requireOptIn: true, dbPort: '5544', appUrl: 'http://localhost:3210', appPort: '3210' }
  assert.throws(() => assertSafe('postgres://u@127.0.0.1:5544/db', {}, o), /E2E_ALLOW=1/)
  assert.throws(() => assertSafe('postgres://u@127.0.0.1:5432/db', { E2E_ALLOW: '1' }, o), /not the local test port 5544/, 'tunnel on another port refused')
  assert.throws(() => assertSafe('postgres://u@127.0.0.1/db', { E2E_ALLOW: '1' }, o), /port \(default\)/)
  assert.throws(() => assertSafe('postgres://u@127.0.0.1:5544/db', { E2E_ALLOW: '1' }, { ...o, appUrl: 'https://thebigideas.org' }), /not the local app/)
  assert.throws(() => assertSafe('postgres://u@127.0.0.1:5544/db', { E2E_ALLOW: '1', NODE_ENV: 'production' }, o), /production/)
  assert.doesNotThrow(() => assertSafe('postgres://u@127.0.0.1:5544/db', { E2E_ALLOW: '1' }, o))
})
