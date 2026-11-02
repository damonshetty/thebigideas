// Removes ONLY test-tagged rows: users with test emails (example-member/minor@example.test, [x]example-acct-*@example.test)
// and what they created, EXAMPLE-tagged reports, and rate-limit keys for the test IP range (10.x) or test users.
// Never touches page_hits or unrelated moderation_log rows. Refuses to run in production or against a non-local database.
export const TEST_EMAIL_SQL = `(email IN ('example-member@example.test','example-minor@example.test') OR email ~ '^x?example-acct-[0-9]+@example\\.test$')`
const LOCAL = ['localhost', '127.0.0.1', '::1', '[::1]']
/** Throws unless this is clearly the local test setup. Options: requireOptIn (E2E_ALLOW=1), dbPort, appUrl + appPort. */
export function assertSafe(url, env = process.env, o = {}) {
  if (env.NODE_ENV === 'production') throw new Error('Refusing to run: NODE_ENV=production')
  if (o.requireOptIn && env.E2E_ALLOW !== '1') throw new Error('Refusing to run: set E2E_ALLOW=1 to confirm this is the local test database')
  const u = new URL(url)
  if (!LOCAL.includes(u.hostname)) throw new Error(`Refusing to run against non-local database host ${u.hostname}`)
  if (o.dbPort && u.port !== o.dbPort) throw new Error(`Refusing to run: database port ${u.port || '(default)'} is not the local test port ${o.dbPort}`)
  if (o.appUrl) { const a = new URL(o.appUrl); if (!LOCAL.includes(a.hostname) || a.port !== o.appPort) throw new Error(`Refusing to run: app ${o.appUrl} is not the local app on port ${o.appPort}`) }
}
export async function cleanupTestData(db, url) {
  assertSafe(url)
  const ids = (sql, a) => db.query(sql, a).then((r) => r.rows.map((x) => x.id))
  const users = await ids(`select id from users where ${TEST_EMAIL_SQL}`)
  const subs = await ids('select id from submissions where submitter_id = any($1)', [users])
  // Also catches orphans from an interrupted run: e2e-titled user-submitted ideas whose submission is gone.
  const ideas = await ids(`select id from ideas where submission_id = any($1) or (type = 'user_submitted' and title = 'EXAMPLE submitted idea (test)' and (submission_id is null or submission_id not in (select id from submissions))) or slug = 'example-e2e-moderator-idea'`, [subs])
  await db.query('delete from scores where idea_id = any($1)', [ideas])
  const own = await ids('select id from comments where user_id = any($1)', [users])
  const comments = await ids('select id from comments where id = any($1) or parent_id = any($1)', [own])
  const reports = await ids(`select id from reports where details like 'EXAMPLE%' or reporter_id = any($1) or (target_collection='comments' and target_id = any($2::text[])) or (target_collection='submissions' and target_id = any($3::text[])) or (target_collection='arguments' and target_id in (select id::text from arguments where user_id = any($1)))`, [users, comments.map(String), subs.map(String)])
  const args = await ids('select id from arguments where user_id = any($1)', [users])
  const s = (a) => a.map(String)
  const log = await db.query(`delete from moderation_log where (target_collection='users' and target_id = any($1)) or (target_collection='comments' and target_id = any($2))
    or (target_collection='submissions' and target_id = any($3)) or (target_collection='reports' and target_id = any($4)) or (target_collection='ideas' and target_id = any($5)) or (target_collection='arguments' and target_id = any($6))`,
    [s(users), s(comments), s(subs), s(reports), s(ideas), s(args)])
  await db.query("delete from reports where target_collection='facts' and details like 'EXAMPLE%'")
  await db.query('delete from fact_corrections where user_id = any($1)', [users])
  await db.query('delete from reports where id = any($1)', [reports])
  await db.query('delete from ideas_rels where parent_id = any($1)', [ideas]); await db.query('delete from ideas where id = any($1)', [ideas])
  await db.query('delete from votes where user_id = any($1) or idea_id = any($2)', [users, ideas])
  await db.query('update comments set parent_id = null where parent_id = any($1)', [comments])
  await db.query('delete from comments where id = any($1)', [comments])
  await db.query('delete from arguments where id = any($1)', [args])
  await db.query('delete from submissions where id = any($1)', [subs])
  const rl = await db.query(`delete from rate_limit_events where key ~ ':10\\.[0-9.]+$' or (cardinality($1::int[]) > 0 and key ~ (':u(' || array_to_string($1::int[], '|') || ')$'))`, [users])
  await db.query('delete from users_sessions where _parent_id = any($1)', [users]).catch(() => {})
  await db.query('delete from users_roles where parent_id = any($1)', [users]).catch(() => {})
  await db.query('delete from users where id = any($1)', [users])
  return { users: users.length, comments: comments.length, submissions: subs.length, reports: reports.length, moderationLog: log.rowCount, rateLimit: rl.rowCount }
}
