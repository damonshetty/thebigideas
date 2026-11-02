// End-to-end check against the local server. UA contains "bot" so nothing is counted in stats.
// Creates EXAMPLE-labelled test content (for screenshots). Run `E2E_ALLOW=1 node scripts/e2e.mjs --cleanup` to remove it.
import fs from 'node:fs'
import pg from 'pg'
import assert from 'node:assert/strict'
import { cleanupTestData, assertSafe } from './test-cleanup.mjs'
const BASE = 'http://localhost:3210', UA = 'thebigideas-e2e-bot/1.0'
const DBURL = fs.readFileSync('.env', 'utf8').match(/DATABASE_URL=(.*)/)[1]
// Safety first, before any DB connection: explicit opt-in, not production, local host AND the local-only ports
// (DB 5544, app 3210), so an SSH tunnel to a remote database on another port can't pass.
try { assertSafe(DBURL, process.env, { requireOptIn: true, dbPort: '5544', appUrl: BASE, appPort: '3210' }) } catch (e) { console.error(String(e.message || e)); process.exit(1) }
const db = new pg.Client({ connectionString: DBURL }); await db.connect()
const EMAIL = 'example-member@example.test', MINOR = 'example-minor@example.test'
const cleanup = async () => console.log('cleanup:', JSON.stringify(await cleanupTestData(db, DBURL)))
if (process.argv.includes('--cleanup')) { await cleanup(); console.log('cleaned'); process.exit(0) }
await cleanup()
const HITS0 = (await db.query('select coalesce(sum(count),0)::int n from page_hits')).rows[0].n
fs.rmSync('.mail', { recursive: true, force: true })
const jar = {}
const req = async (path, { method = 'POST', body, form, cookie = jar } = {}) => {
  const headers = { 'user-agent': UA, origin: BASE, 'cf-connecting-ip': '10.0.0.1', cookie: Object.entries(cookie).map(([k, v]) => `${k}=${v}`).join('; ') }
  if (body) headers['content-type'] = 'application/json'
  const r = await fetch(BASE + path, { method, headers, body: body ? JSON.stringify(body) : form, redirect: 'manual' })
  for (const c of r.headers.getSetCookie?.() ?? []) { const [kv] = c.split(';'); const [k, ...v] = kv.split('='); cookie[k] = v.join('=') }
  return r
}
const mail = () => fs.readdirSync('.mail').sort().map((f) => JSON.parse(fs.readFileSync(`.mail/${f}`, 'utf8')))
const PW = 'Example-pass-' + Math.random().toString(36).slice(2)
let r = await req('/actions/signup', { body: { displayName: 'EXAMPLE member', email: EMAIL, password: PW, termsAccepted: 'on' } })
assert.equal(r.status, 400, 'signup without age tick must fail')
r = await req('/actions/signup', { body: { displayName: 'EXAMPLE member', email: EMAIL, password: PW, ageConfirmed: 'on', termsAccepted: 'on' } })
assert.equal(r.status, 400, 'signup without age group must fail')
r = await req('/actions/signup', { body: { displayName: 'EXAMPLE member', email: EMAIL, password: PW, ageBand: '18+', ageConfirmed: 'on', termsAccepted: 'on' } })
assert.equal(r.status, 200)
const vmail = mail().find((m) => /Confirm/.test(m.subject)); assert.ok(vmail, 'verification email in dev stub')
r = await req('/api/users/login', { body: { email: EMAIL, password: PW } }); assert.notEqual(r.status, 200, 'unverified cannot log in')
const vtoken = vmail.html.match(/token=([a-f0-9]+)/)[1]
r = await req(`/verify?token=${vtoken}`, { method: 'GET' }); assert.match(await r.text(), /email is confirmed/)
r = await req('/api/users/login', { body: { email: EMAIL, password: PW } }); assert.equal(r.status, 200, 'login after verify')
const idea = (await db.query("select id from ideas where slug='example-scored-idea'")).rows[0].id
const newIdea = (await db.query("select id from ideas where slug='example-new-idea'")).rows[0].id
r = await req('/actions/vote', { body: { ideaId: newIdea } }); assert.equal(r.status, 403, 'new account cannot vote yet')
await db.query("update users set created_at = now() - interval '3 days' where email=$1", [EMAIL])
r = await req('/actions/vote', { body: { ideaId: newIdea } }); assert.equal(r.status, 200, 'vote after min account age')
r = await req('/actions/vote', { body: { ideaId: newIdea } }); assert.equal(r.status, 409)
r = await req('/actions/comment', { body: { ideaId: idea, body: 'EXAMPLE comment from a test member (not real).' } })
assert.equal((await r.json()).status, 'pending', 'first comment pre-moderated')
r = await req('/actions/report', { body: { targetCollection: 'ideas', targetId: String(idea), reason: 'other', details: 'EXAMPLE report from the end-to-end test.' } }); assert.equal(r.status, 200)
r = await req('/actions/report', { body: { targetCollection: 'nope', targetId: '1', reason: 'other' } }); assert.equal(r.status, 400)
r = await req('/actions/submit', { body: { title: 'EXAMPLE submitted idea (test)', description: 'EXAMPLE description from the end-to-end test. Not a real idea.', declOriginator: 'on', declNoConfidential: 'on', declLicence: 'on', ipWarningAcknowledged: 'on' } }); assert.equal(r.status, 200)
r = await req('/moderation', { method: 'GET' }); assert.equal(r.status, 404, 'members cannot see the queue')
// under-18 member: age band stored (no DOB), privacy defaults off, every comment pre-moderated
{ const mj = {}
  r = await req('/actions/signup', { cookie: mj, body: { displayName: 'EXAMPLE young member', email: MINOR, password: PW, ageBand: '13-17', ageConfirmed: 'on', termsAccepted: 'on' } }); assert.equal(r.status, 200)
  const u = (await db.query('select id, age_band, privacy_public_profile, privacy_direct_messages, privacy_share_location, privacy_personalised_ads from users where email=$1', [MINOR])).rows[0]
  assert.equal(u.age_band, '13-17'); assert.ok(!u.privacy_public_profile && !u.privacy_direct_messages && !u.privacy_share_location && !u.privacy_personalised_ads, 'high-privacy defaults')
  await db.query('update users set _verified=true where id=$1', [u.id])
  for (let i = 0; i < 5; i++) await db.query("insert into comments (idea_id, user_id, author_name, body, status, moderation_mode, updated_at, created_at) values ($1,$2,'EXAMPLE young member','EXAMPLE approved (test)','published','pre',now(),now())", [idea, u.id])
  r = await req('/api/users/login', { cookie: mj, body: { email: MINOR, password: PW } }); assert.equal(r.status, 200)
  r = await req('/actions/comment', { cookie: mj, body: { ideaId: idea, body: 'EXAMPLE comment from a young test member (not real).' } })
  assert.equal((await r.json()).status, 'pending', 'under-18 comments always pre-moderated, even after approvals')
  await db.query("delete from comments where user_id=$1 and body='EXAMPLE approved (test)'", [u.id])
  assert.equal((await db.query("select author_name from comments where user_id=$1 and body like 'EXAMPLE comment from a young%'", [u.id])).rows[0].author_name, null, 'no name stored at post time')
  { // public name is computed at render time from the member's CURRENT age group
    const slug = (await db.query('select slug from ideas where id=$1', [idea])).rows[0].slug
    await db.query("update comments set status='published' where user_id=$1 and body like 'EXAMPLE comment from a young%'", [u.id])
    const label = async () => { const t = (await (await req(`/idea/${slug}`, { method: "GET", cookie: {} })).text()).replace(/<!-- -->/g, ""); const m = t.match(/<p class="small muted">([^<]*?) · [^<]*<\/p><p>EXAMPLE comment from a young/); return m?.[1] }
    assert.equal(await label(), 'Member', 'minor shown as Member')
    await db.query("update users set age_band='18+' where id=$1", [u.id]); assert.equal(await label(), 'EXAMPLE young member', 'adult now: real display name')
    await db.query('update users set age_band=null where id=$1', [u.id]); assert.equal(await label(), 'Member', 'unknown age group shown as Member')
    await db.query("update users set age_band='13-17' where id=$1", [u.id])
    await db.query("update comments set status='pending' where user_id=$1 and body like 'EXAMPLE comment from a young%'", [u.id]) }
  r = await req('/actions/argument', { cookie: mj, body: { ideaId: idea, side: 'for', text: 'EXAMPLE point from a young test member.' } }); assert.equal(r.status, 200)
  assert.equal((await db.query("select author_name from arguments where user_id=$1", [u.id])).rows[0].author_name, null, 'no name stored on arguments')
  // safety fields cannot be self-edited through the REST API
  r = await req(`/api/users/${u.id}`, { method: 'PATCH', cookie: mj, body: { ageBand: '18+', roles: ['admin'], ageConfirmedMin: 99, termsVersion: 'x', status: 'active', privacy: { publicProfile: true, directMessages: true } } })
  const after = (await db.query('select age_band, age_confirmed_min, terms_version, privacy_public_profile, privacy_direct_messages, (select array_agg(value::text) from users_roles where parent_id=users.id) roles from users where id=$1', [u.id])).rows[0]
  assert.equal(after.age_band, '13-17', 'minor cannot change own age band'); assert.deepEqual(after.roles, ['member'], 'cannot self-promote')
  assert.equal(Number(after.age_confirmed_min), 13); assert.equal(after.terms_version, 'draft-0.1'); assert.ok(!after.privacy_public_profile && !after.privacy_direct_messages)
  r = await req(`/api/users/${u.id}`, { method: 'PATCH', cookie: mj, body: { email: 'example-hijack@example.test' } })
  assert.notEqual(r.status, 200, 'member cannot change own email via API')
  assert.equal((await db.query('select email from users where id=$1', [u.id])).rows[0].email, MINOR)
  r = await req('/actions/comment', { cookie: mj, body: { ideaId: idea, body: 'EXAMPLE second comment from a young test member (not real).' } })
  assert.equal((await r.json()).status, 'pending', 'still pre-moderated after PATCH attempt')
  // GDPR: export and self-service delete
  r = await req('/actions/account/export', { method: 'GET', cookie: mj }); assert.equal(r.status, 200)
  const ex = await r.json(); assert.equal(ex.account.email, MINOR); assert.ok(!JSON.stringify(ex).includes('"hash"'), 'no hash in export')
  assert.match(r.headers.get('content-disposition') || '', /attachment/)
  r = await req('/actions/account/export', { method: 'GET', cookie: {} }); assert.equal(r.status, 401)
  r = await req('/actions/account/delete', { cookie: mj, body: { password: 'wrong-password-x', confirm: 'DELETE' } }); assert.equal(r.status, 403)
  r = await req('/actions/account/delete', { cookie: mj, body: { password: PW, confirm: 'nope' } }); assert.equal(r.status, 400)
  r = await req('/actions/account/delete', { cookie: mj, body: { password: PW, confirm: 'DELETE' } }); assert.equal(r.status, 200, 'self-delete')
  assert.equal((await db.query('select count(*)::int n from users where email=$1', [MINOR])).rows[0].n, 0, 'account gone')
  assert.equal((await db.query("select count(*)::int n from comments where body like 'EXAMPLE comment from a young%'")).rows[0].n, 0, 'comments gone') }
// logout + password reset via dev mail stub
r = await req('/api/users/logout'); assert.equal(r.status, 200)
r = await req('/actions/forgot-password', { body: { email: EMAIL } }); assert.equal(r.status, 200)
const rmail = mail().find((m) => /Reset/.test(m.subject)); assert.ok(rmail)
const PW2 = PW + 'x'
r = await req('/api/users/reset-password', { body: { token: rmail.html.match(/token=([a-f0-9]+)/)[1], password: PW2 } }); assert.equal(r.status, 200)
r = await req('/api/users/login', { body: { email: EMAIL, password: PW2 }, cookie: {} }); assert.equal(r.status, 200, 'login with new password')
// signup rate limit: 5/hour/IP
const ipjar = {}; let codes = []
for (let i = 0; i < 6; i++) codes.push((await fetch(BASE + '/actions/signup', { method: 'POST', headers: { 'user-agent': UA, origin: BASE, 'content-type': 'application/json', 'cf-connecting-ip': '10.1.2.3' }, body: '{}' })).status)
assert.equal(codes.at(-1), 429, 'signup rate limit')
// forged X-Forwarded-For must not open new buckets (only CF-Connecting-IP is trusted)
codes.length = 0
for (let i = 0; i < 6; i++) codes.push((await fetch(BASE + '/actions/signup', { method: 'POST', headers: { 'user-agent': UA, origin: BASE, 'content-type': 'application/json', 'cf-connecting-ip': '10.9.9.9', 'x-forwarded-for': `1.1.1.${i}` }, body: '{}' })).status)
assert.equal(codes.at(-1), 429, 'XFF spoofing ignored')
// admin moderation
const cred = Object.fromEntries(fs.readFileSync('.local-admin-credentials', 'utf8').trim().split('\n').map((l) => l.split(/=(.*)/s).slice(0, 2)))
const admin = {}
r = await req('/api/users/login', { body: { email: cred.email, password: cred.password }, cookie: admin }); assert.equal(r.status, 200)
// Repeated local e2e runs within an hour would trip the admin's own per-user rate limits; clear only the local admin's keys (local DB only, see assertSafe).
{ const aid = (await db.query('select id from users where email=$1', [cred.email])).rows[0].id; await db.query("delete from rate_limit_events where key ~ (':u' || $1::text || '$')", [aid]) }
// Secondary facts do not count towards the Score (Damon, 1 Nov 2026): a real (non-example) sub-score must cite a confirmed official/primary fact.
{ const mv = (await db.query("select id from method_versions order by id limit 1")).rows[0].id
  const sec = (await db.query("select f.id, f.idea_id from facts f join ideas i on i.id=f.idea_id where f.source_type='secondary' and not coalesce(i.is_example,false) order by f.id limit 1")).rows[0]
  const before = (await db.query('select count(*)::int n from scores')).rows[0].n
  const post = (subs, who = admin, extra = {}) => req('/api/scores', { cookie: who, body: { idea: sec.idea_id, methodVersion: mv, subScores: subs, ...extra } })
  r = await post([{ key: 'reach', value: 70 }]); assert.equal(r.status, 400, 'sub-score with no evidence blocked'); assert.match(await r.text(), /cites no fact/)
  r = await post([{ key: 'recognition', value: 70, evidence: [sec.id] }]); assert.equal(r.status, 400, 'secondary-only evidence blocked'); assert.match(await r.text(), /official or primary/)
  // B-1 bypass: ticking isExample on a real idea's score must not skip the check (admin and moderator)
  r = await post([{ key: 'reach', value: 70 }], admin, { isExample: true }); assert.equal(r.status, 400, 'admin: isExample on a real idea does not bypass')
  const modId = (await db.query('select id from users where email=$1', [EMAIL])).rows[0].id
  await db.query("update users_roles set value='moderator' where parent_id=$1", [modId])
  try {
    const mod = {}; r = await req('/api/users/login', { body: { email: EMAIL, password: PW2 }, cookie: mod }); assert.equal(r.status, 200)
    // B-2: a moderator can't flip the IDEA's EXAMPLE flag (admin-only field access; the value is dropped, not saved)
    r = await req(`/api/ideas/${sec.idea_id}`, { method: 'PATCH', cookie: mod, body: { isExample: true } }); assert.ok([200, 403].includes(r.status))
    assert.equal((await db.query('select coalesce(is_example,false) e from ideas where id=$1', [sec.idea_id])).rows[0].e, false, 'moderator cannot tick idea EXAMPLE')
    r = await req('/api/ideas', { cookie: mod, body: { title: 'EXAMPLE e2e moderator idea', slug: 'example-e2e-moderator-idea', type: 'concept', categories: [(await db.query('select id from categories limit 1')).rows[0].id], isExample: true } })
    if (r.status === 201) { const d = (await r.json()).doc; assert.equal(d.isExample, false, 'moderator cannot create an EXAMPLE idea'); await db.query('delete from ideas_rels where parent_id=$1', [d.id]); await db.query('delete from ideas where id=$1', [d.id]) }
    r = await post([{ key: 'reach', value: 70 }], mod, { isExample: true }); assert.equal(r.status, 400, 'moderator: isExample bypass blocked'); assert.match(await r.text(), /cites no fact/)
    r = await post([{ key: 'reach', value: null }], mod, { isExample: true }); assert.equal(r.status, 201, 'moderator may save a blank score')
    const d = (await r.json()).doc; assert.equal(d.isExample, false, 'isExample follows the idea, not the request')
    r = await req(`/api/scores/${d.id}`, { method: 'PATCH', cookie: mod, body: { isExample: true, subScores: [{ key: 'reach', value: 90 }] } }); assert.equal(r.status, 400, 'moderator: PATCH isExample bypass blocked')
    await db.query('delete from scores where id=$1', [d.id])
  } finally { await db.query("update users_roles set value='member' where parent_id=$1", [modId]) }
  r = await post([{ key: 'reach', value: null }]); assert.equal(r.status, 201, 'blank sub-score allowed'); const made = (await r.json()).doc.id
  r = await req(`/api/scores/${made}`, { method: 'PATCH', cookie: admin, body: { subScores: [{ key: 'reach', value: 50, evidence: [sec.id] }] } }); assert.equal(r.status, 400, 'update with secondary-only evidence blocked')
  // A cited fact can't be unconfirmed, relabelled, moved or deleted out from under a score.
  let fid
  try {
    r = await req('/api/facts', { cookie: admin, body: { idea: sec.idea_id, field: 'EXAMPLE e2e evidence fact (temporary)', value: '1', kind: 'impact', supports: 'reach', sourceUrl: 'https://example.org/e2e', sourceType: 'official', checkedOn: '2026-11-01', status: 'confirmed' } })
    assert.equal(r.status, 201, 'temp fact'); fid = (await r.json()).doc.id
    r = await req(`/api/scores/${made}`, { method: 'PATCH', cookie: admin, body: { subScores: [{ key: 'reach', value: 50, evidence: [fid] }] } }); assert.equal(r.status, 200, 'official evidence accepted')
    const other = (await db.query('select id from ideas where id<>$1 and not coalesce(is_example,false) limit 1', [sec.idea_id])).rows[0].id
    for (const [what, body] of [['unconfirm', { status: 'unconfirmed' }], ['relabel', { sourceType: 'secondary' }], ['move', { idea: other }], ['re-criterion', { supports: 'depth' }]]) {
      r = await req(`/api/facts/${fid}`, { method: 'PATCH', cookie: admin, body }); assert.equal(r.status, 400, `cited fact ${what} blocked`); assert.match(await r.text(), new RegExp(`score ${made}`)) }
    r = await req(`/api/facts/${fid}`, { method: 'PATCH', cookie: admin, body: { value: '2' } }); assert.equal(r.status, 200, 'harmless edit of a cited fact allowed')
    r = await req(`/api/facts/${fid}`, { method: 'DELETE', cookie: admin }); assert.equal(r.status, 400, 'cited fact delete blocked'); assert.match(await r.text(), /cited as evidence/)
  } finally { await db.query('delete from scores where id=$1', [made]); if (fid) await db.query('delete from facts where id=$1', [fid]) }
  assert.equal((await db.query('select count(*)::int n from scores')).rows[0].n, before)
  { const t = await (await req('/data-quality', { method: 'GET', cookie: admin })).text(); assert.match(t, /Scores without official or primary evidence/) } }
const sub = (await db.query("select s.id from submissions s join users u on u.id=s.submitter_id where u.email=$1", [EMAIL])).rows[0].id
const fd = new URLSearchParams({ collection: 'submissions', id: String(sub), value: 'published', note: 'EXAMPLE moderation decision' })
r = await fetch(BASE + '/actions/moderate', { method: 'POST', headers: { 'user-agent': UA, origin: BASE, 'content-type': 'application/x-www-form-urlencoded', cookie: Object.entries(admin).map(([k, v]) => `${k}=${v}`).join('; ') }, body: fd, redirect: 'manual' })
assert.equal(r.status, 303)
assert.equal((await db.query('select count(*)::int n from ideas where submission_id=$1', [sub])).rows[0].n, 1, 'published submission becomes a New Idea')
// The idea's EXAMPLE flag is admin-only; e2e test ideas are tagged EXAMPLE so they never look real (and New Ideas shows the tag).
{ const ideaE = (await db.query('select id from ideas where submission_id=$1', [sub])).rows[0].id
  r = await req(`/api/ideas/${ideaE}`, { method: 'PATCH', cookie: admin, body: { isExample: true } }); assert.equal(r.status, 200, 'admin can tick EXAMPLE')
  assert.equal((await db.query('select is_example from ideas where id=$1', [ideaE])).rows[0].is_example, true)
  { const t = (await (await req('/new-ideas', { method: 'GET', cookie: {} })).text()).replace(/<!-- -->/g, '')
    assert.match(t, /EXAMPLE submitted idea \(test\)<\/a> <span class="tag example">Example<\/span>/, 'New Ideas tags the e2e idea as Example') }
  const mv = (await db.query("select id from method_versions order by id limit 1")).rows[0].id
  let sc
  try {
    r = await req(`/api/ideas/${ideaE}`, { method: 'PATCH', cookie: admin, body: { isExample: false } }); assert.equal(r.status, 200, 'untick allowed with no scores')
    r = await req('/api/scores', { cookie: admin, body: { idea: ideaE, methodVersion: mv, subScores: [{ key: 'reach', value: null }] } }); assert.equal(r.status, 201); sc = (await r.json()).doc.id
    assert.equal((await db.query('select is_example from scores where id=$1', [sc])).rows[0].is_example, false)
    r = await req(`/api/ideas/${ideaE}`, { method: 'PATCH', cookie: admin, body: { isExample: true } }); assert.equal(r.status, 200)
    assert.equal((await db.query('select is_example from scores where id=$1', [sc])).rows[0].is_example, true, 'score EXAMPLE flag re-synced from idea (afterChange)')
    r = await req(`/api/ideas/${ideaE}`, { method: 'PATCH', cookie: admin, body: { isExample: false } }); assert.equal(r.status, 400, 'untick blocked while EXAMPLE scores exist'); assert.match(await r.text(), /Cannot untick EXAMPLE/)
    assert.equal((await db.query('select is_example from ideas where id=$1', [ideaE])).rows[0].is_example, true)
    // Narrowed block: a NON-example score (flag drift) on an EXAMPLE idea does not block the untick, but the afterChange
    // re-sync re-runs its evidence check in the same transaction, so a score with no evidence rolls the untick back.
    await db.query('update scores set is_example=false where id=$1', [sc]); await db.query("update scores_sub_scores set value=50 where _parent_id=$1 and key='reach'", [sc])
    r = await req(`/api/ideas/${ideaE}`, { method: 'PATCH', cookie: admin, body: { isExample: false } }); assert.equal(r.status, 400, 'untick rolled back by the evidence re-check')
    assert.doesNotMatch(await r.text(), /Cannot untick EXAMPLE/, 'it was the evidence check, not the EXAMPLE-score block')
    assert.equal((await db.query('select is_example from ideas where id=$1', [ideaE])).rows[0].is_example, true, 'idea still EXAMPLE after rollback')
    assert.equal((await db.query('select is_example from scores where id=$1', [sc])).rows[0].is_example, false, 'score unchanged after rollback')
  } finally { if (sc) await db.query('delete from scores where id=$1', [sc]) } }
assert.ok((await db.query('select count(*)::int n from moderation_log')).rows[0].n >= 1, 'moderation logged')
assert.equal((await db.query('select coalesce(sum(count),0)::int n from page_hits')).rows[0].n, HITS0, 'bot UA never counted')
r = await req('/search?q=exampel%20scord', { method: 'GET', cookie: {} }); assert.match(await r.text(), /example-scored-idea/, 'fuzzy search')
r = await req('/actions/similar?q=exampel%20scored', { method: 'GET', cookie: {} }); assert.equal(r.status, 200); assert.ok((await r.json()).hits.some((h) => h.slug === 'example-scored-idea'), 'similar ideas')
r = await req('/idea/example-scored-idea', { method: 'GET', cookie: {} }); { const t = await r.text()
  assert.ok(!/Range \d+(\.\d+)?–\d/.test(t), 'no Range X–Y wording'); assert.match(t, /Uncertainty:/); assert.match(t, /confidence:/)
  assert.match(t, /Shared credit/); assert.ok(!t.includes('unsourced claim (never shown)'), 'unsourced credit hidden')
  assert.match(t, /Score history/); assert.match(t, /Why it moved/); assert.match(t, /BibTeX/); assert.ok(!/<img[^>]+example\.org/.test(t)) }
// Built on / For-Against: only sourced links & moderated points are public; member points are always pre-moderated
r = await req('/idea/example-scored-idea', { method: 'GET', cookie: {} }); { const t = await r.text()
  assert.match(t, /Built upon by/); assert.match(t, /EXAMPLE: Follow-on idea/); assert.match(t, /For and against/)
  assert.match(t, /EXAMPLE sourced point/); assert.match(t, /approved by a moderator \(layout only\)/); assert.ok(!t.includes('awaiting moderation: must not'), 'pending point hidden') }
r = await req('/idea/example-follow-on', { method: 'GET', cookie: {} }); { const t = await r.text()
  assert.match(t, /Built on/); assert.ok(!t.includes('unsourced lead'), 'unsourced link hidden'); assert.ok(!t.includes('Inspired by'), 'lead relation hidden') }
r = await req('/actions/argument', { body: { ideaId: idea, side: 'for', text: 'EXAMPLE e2e opinion point from a member.' }, cookie: {} }); assert.ok(r.status >= 400, 'argument needs sign-in')
r = await req('/actions/argument', { body: { ideaId: idea, side: 'for', text: 'EXAMPLE e2e opinion point from a member.' } }); assert.equal(r.status, 200, 'member argument accepted')
{ const a = (await db.query("select kind, status from arguments where text='EXAMPLE e2e opinion point from a member.'")).rows[0]; assert.equal(a.kind, 'opinion'); assert.equal(a.status, 'pending') }
r = await req('/actions/argument', { body: { ideaId: idea, side: 'sideways', text: 'EXAMPLE bad side value here' } }); assert.equal(r.status, 400)
r = await req('/idea/example-scored-idea', { method: 'GET', cookie: {} }); assert.ok(!(await r.text()).includes('EXAMPLE e2e opinion point'), 'member point not public before moderation')
// Research drafts: invisible publicly (page, API facts, search); staff preview works
{ const d = (await db.query("select slug, id from ideas where slug='public-key-cryptography' and status='draft'")).rows[0]
  if (d) {
    r = await req('/idea/public-key-cryptography', { method: 'GET', cookie: {} }); assert.equal(r.status, 404, 'draft idea not public')
    r = await req('/idea/public-key-cryptography?preview=1', { method: 'GET', cookie: {} }); assert.equal(r.status, 404, 'preview needs staff')
    r = await req('/idea/public-key-cryptography?preview=1', { method: 'GET' }); assert.equal(r.status, 404, 'preview not for members')
    r = await req(`/api/facts?where[idea][equals]=${d.id}`, { method: 'GET', cookie: {} }); assert.equal((await r.json()).totalDocs, 0, 'draft facts not in public API')
    r = await req('/api/leads', { method: 'GET', cookie: {} }); assert.notEqual(r.status, 200, 'leads staff-only')
    r = await req('/search?q=public-key', { method: 'GET', cookie: {} }); assert.ok(!(await r.text()).includes('/idea/public-key-cryptography'), 'draft not searchable')
    r = await req('/idea/public-key-cryptography?preview=1', { method: 'GET', cookie: admin }); { const t = await r.text(); assert.equal(r.status, 200)
      assert.match(t, /Draft preview \(staff only\)/); assert.match(t, /Shared credit/); assert.match(t, /GCHQ/); assert.match(t, /Not yet scored/); assert.match(t, /Research leads/) }
    { const t = await (await req('/idea/public-key-cryptography?preview=1', { method: 'GET', cookie: admin })).text()
      assert.ok(!/Vote for this idea|Post comment|Report this idea|Add your view/.test(t), 'no forms on draft preview'); assert.match(t, /switched off in draft preview/) }
    for (const [path, body] of [['/actions/vote', { ideaId: d.id }], ['/actions/comment', { ideaId: d.id, body: 'EXAMPLE draft comment' }], ['/actions/argument', { ideaId: d.id, side: 'for', text: 'EXAMPLE draft point text' }],
      ['/actions/report', { targetCollection: 'ideas', targetId: d.id, reason: 'other', details: 'EXAMPLE draft report' }]]) {
      for (const who of [jar, admin]) { r = await req(path, { body, cookie: who }); assert.ok([403, 404].includes(r.status), `${path} refused for draft (${r.status})`) } }
    assert.equal((await db.query('select count(*)::int n from reports where target_collection=$1 and target_id=$2', ['ideas', String(d.id)])).rows[0].n, 0)
    // Fact confirmation + publish gate
    { const pid = (await db.query("select id from ideas where slug='penicillin'")).rows[0].id
      const fid = (await db.query("select id from facts where idea_id=$1 and status='unconfirmed' and source_type in ('official','primary') order by id limit 1", [pid])).rows[0].id
      const before = (await db.query('select checked_on from facts where id=$1', [fid])).rows[0].checked_on
      r = await req(`/api/ideas/${pid}`, { method: 'PATCH', cookie: admin, body: { status: 'published' } }); assert.equal(r.status, 400, 'publish blocked with unconfirmed facts')
      assert.match(JSON.stringify(await r.json()), /still unconfirmed/)
      assert.equal((await db.query('select status from ideas where id=$1', [pid])).rows[0].status, 'draft')
      const form = (who) => fetch(BASE + '/actions/confirm-fact', { method: 'POST', redirect: 'manual', headers: { 'user-agent': UA, origin: BASE, 'cf-connecting-ip': '10.0.0.1', cookie: Object.entries(who).map(([k, v]) => `${k}=${v}`).join('; ') }, body: new URLSearchParams({ id: String(fid), note: 'EXAMPLE e2e confirmation' }) })
      r = await form(jar); assert.equal(r.status, 404, 'members cannot confirm facts')
      r = await form(admin); assert.equal(r.status, 303)
      const f = (await db.query('select status, confirmed_by_id, confirmed_at, confirm_note from facts where id=$1', [fid])).rows[0]
      assert.equal(f.status, 'confirmed'); assert.ok(f.confirmed_by_id && f.confirmed_at); assert.equal(f.confirm_note, 'EXAMPLE e2e confirmation')
      assert.equal(String((await db.query('select checked_on from facts where id=$1', [fid])).rows[0].checked_on), String(before), 'researcher checkedOn kept')
      assert.equal((await db.query("select count(*)::int n from moderation_log where target_collection='facts' and target_id=$1 and reason='EXAMPLE e2e confirmation'", [String(fid)])).rows[0].n, 1, 'confirmation logged')
      r = await req(`/api/facts/${fid}`, { method: 'GET', cookie: {} }); assert.notEqual(r.status, 200, 'confirmed fact on a draft idea still not public')
      // Secondary sources (Damon, 1 Nov 2026) can be confirmed by staff and are shown with a 'Secondary source' label; leads cannot
      { const sid = (await db.query("select id from facts where source_type='secondary' and status='unconfirmed' order by id limit 1")).rows[0]?.id
        if (sid) { const sf = (who) => fetch(BASE + '/actions/confirm-fact', { method: 'POST', redirect: 'manual', headers: { 'user-agent': UA, origin: BASE, cookie: Object.entries(who).map(([k, v]) => `${k}=${v}`).join('; ') }, body: new URLSearchParams({ id: String(sid), note: 'EXAMPLE e2e secondary' }) })
          r = await sf(jar); assert.equal(r.status, 404, 'members cannot confirm secondary')
          r = await sf(admin); assert.equal(r.status, 303, 'staff can confirm secondary')
          const sr = (await db.query('select status, confirmed_by_id, confirmed_at from facts where id=$1', [sid])).rows[0]
          assert.equal(sr.status, 'confirmed'); assert.ok(sr.confirmed_by_id && sr.confirmed_at, 'secondary confirmation records who/when')
          const slug = (await db.query('select i.slug from facts f join ideas i on i.id=f.idea_id where f.id=$1', [sid])).rows[0].slug
          const pt = await (await req(`/idea/${slug}?preview=1`, { method: 'GET', cookie: admin })).text()
          assert.match(pt, /Secondary source/, 'secondary label shown'); assert.match(pt, /\/method#secondary-sources/, 'label explained')
          await db.query("update facts set status='unconfirmed', confirmed_by_id=null, confirmed_at=null, confirm_note=null where id=$1", [sid])
          await db.query("delete from moderation_log where target_collection='facts' and target_id=$1", [String(sid)]) } }
      { const lid = (await db.query("select id from facts where source_type='lead' order by id limit 1")).rows[0]?.id
        if (lid) { r = await req(`/api/facts/${lid}`, { method: 'PATCH', cookie: admin, body: { status: 'confirmed' } }); assert.equal(r.status, 400, 'lead facts cannot be confirmed') } }
      { const mt = await (await fetch(BASE + '/method', { headers: { 'user-agent': UA } })).text(); assert.match(mt, /id="secondary-sources"/); assert.match(mt, /Secondary sources are labelled/) }
      // Cross-site confirm is refused
      { const x = await fetch(BASE + '/actions/confirm-fact', { method: 'POST', redirect: 'manual', headers: { 'user-agent': UA, origin: 'https://evil.example', cookie: Object.entries(admin).map(([k, v]) => `${k}=${v}`).join('; ') }, body: new URLSearchParams({ id: String(fid) }) }); assert.equal(x.status, 403) }
      // restore research state (e2e must not confirm real facts)
      await db.query("update facts set status='unconfirmed', confirmed_by_id=null, confirmed_at=null, confirm_note=null where id=$1", [fid])
      await db.query("delete from moderation_log where target_collection='facts' and target_id=$1 and reason='EXAMPLE e2e confirmation'", [String(fid)])
      // Admin status edit to confirmed also records who and when
      r = await req(`/api/facts/${fid}`, { method: 'PATCH', cookie: admin, body: { status: 'confirmed' } }); assert.equal(r.status, 200)
      { const g = (await db.query('select confirmed_by_id, confirmed_at from facts where id=$1', [fid])).rows[0]; assert.ok(g.confirmed_by_id && g.confirmed_at, 'admin confirm records who/when') }
      await db.query("update facts set status='unconfirmed', confirmed_by_id=null, confirmed_at=null, confirm_note=null where id=$1", [fid])
      await db.query("delete from moderation_log where target_collection='facts' and target_id=$1 and created_at > now() - interval '5 minutes'", [String(fid)]) }
    r = await req('/idea/nuclear-fission?preview=1', { method: 'GET', cookie: admin }); { const t = await r.text(); assert.ok(!t.includes('15.16%</strong>'), 'flagged conflict not a fact'); assert.match(t, /contradicted/) }
  } else console.log('note: research import not loaded; draft checks skipped')
}
r = await req('/data-quality', { method: 'GET', cookie: {} }); assert.equal(r.status, 404, 'data quality staff-only')
r = await req('/data-quality', { method: 'GET' }); assert.equal(r.status, 404, 'data quality not for members')
r = await req('/data-quality?missing=reach', { method: 'GET', cookie: admin }); { const t = await r.text(); assert.equal(r.status, 200); assert.match(t, /Data quality/); assert.match(t, /Missing Reach/); assert.match(t, /Confirmed with no reviewer/) }
r = await req('/data-quality?examples=1', { method: 'GET', cookie: admin }); assert.match(await r.text(), /None. Every confirmed fact has a named reviewer/, 'seed facts have a reviewer')
{ // CSRF: cross-site and origin-less POSTs to /actions are refused before any handler
  for (const o of ['https://evil.example', null]) { const h = { 'user-agent': UA, 'content-type': 'application/x-www-form-urlencoded' }; if (o) h.origin = o
    const x = await fetch(BASE + '/actions/vote', { method: 'POST', headers: h, body: 'idea=1', redirect: 'manual' }); assert.equal(x.status, 403, `csrf ${o}`) } }
{ // page titles: under 60 chars, no doubled tokens such as "(draft) (draft)"
  for (const u of ['/', '/ranking', '/method', '/search', '/submit', '/new-ideas', '/peoples-rank', '/signup', '/login', '/no-such-page', '/category/medicine-and-health', '/idea/example-scored-idea',
    '/legal/terms-of-service', '/legal/submission-licence', '/legal/privacy-policy', '/legal/cookie-notice', '/legal/community-guidelines', '/legal/copyright-takedown', '/legal/online-safety-risk-assessment', '/legal/disclaimer', '/legal/complaints', '/legal/young-people', '/legal/childrens-code-assessment', '/legal/dpia']) {
    const t = (await (await req(u, { method: 'GET', cookie: {} })).text()).match(/<title>([^<]*)<\/title>/)?.[1].replace(/&amp;/g, '&').replace(/&#x27;|&#39;/g, "'") ?? ''
    assert.ok(t && t.length < 60, `${u} title length ${t.length}: ${t}`)
    const toks = t.toLowerCase().split(/\s+/); for (let k = 1; k < toks.length; k++) assert.notEqual(toks[k], toks[k - 1], `${u} repeated token in title: ${t}`)
    assert.ok(!/(\(draft\)).*\1/i.test(t), `${u} doubled (draft): ${t}`) } }
{ // SEO: unique descriptions, self-canonicals, OG/Twitter, one ' | ' separator, noindex everywhere, JSON-LD without ratings
  const pages = ['/', '/ranking', '/method', '/about', '/search', '/submit', '/new-ideas', '/peoples-rank', '/signup', '/login', '/category/medicine-and-health', '/idea/example-scored-idea', '/legal/privacy-policy', '/legal/terms-of-service']
  const descs = new Map(), attr = (t, re) => t.match(re)?.[1]?.replace(/&amp;/g, '&')
  for (const u of pages) { const x = await req(u, { method: 'GET', cookie: {} }), t = await x.text()
    assert.equal(x.status, 200, u); assert.match(x.headers.get('x-robots-tag') || '', /noindex/, `${u} header noindex`)
    assert.match(t, /<meta name="robots" content="noindex/, `${u} meta noindex`)
    const d = attr(t, /<meta name="description" content="([^"]*)"/); assert.ok(d && d.length > 40 && d.length <= 160, `${u} description: ${d}`)
    assert.ok(!descs.has(d), `${u} duplicate description with ${descs.get(d)}`); descs.set(d, u)
    const c = attr(t, /<link rel="canonical" href="([^"]*)"/); assert.ok(c && new URL(c).pathname === u && !new URL(c).search, `${u} canonical ${c}`)
    assert.match(t, /<meta property="og:title"/); assert.match(t, /<meta property="og:image" content="[^"]*\/og\.png"/); assert.match(t, /<meta name="twitter:card" content="summary_large_image"/)
    const title = t.match(/<title>([^<]*)<\/title>/)[1]; assert.ok(!title.includes('·'), `${u} old separator`); assert.ok((title.match(/ \| /g) || []).length <= 1, `${u} one separator`)
    assert.ok(!/AggregateRating|"@type":"Rating"/.test(t), `${u} no rating markup`)
    if (u !== '/') assert.match(t, /"@type":"BreadcrumbList"/, `${u} breadcrumbs`) }
  for (const [u, clean] of [['/ranking?sort=peoples', '/ranking'], ['/search?q=example', '/search']]) {
    const t = await (await req(u, { method: 'GET', cookie: {} })).text(); assert.equal(new URL(attr(t, /<link rel="canonical" href="([^"]*)"/)).pathname + new URL(attr(t, /<link rel="canonical" href="([^"]*)"/)).search, clean, `${u} canonical clean`) }
  { const t = await (await req('/search?q=example', { method: 'GET', cookie: {} })).text(); assert.match(t, /<meta name="robots" content="noindex, follow"/, 'search stays noindex after launch') }
  { const t = await (await req('/', { method: 'GET', cookie: {} })).text(); assert.match(t, /"@type":"WebSite"/); assert.match(t, /"@type":"Organization"/) }
  { const t = await (await req('/idea/example-scored-idea', { method: 'GET', cookie: {} })).text(); assert.match(t, /"@type":"Article"/) }
  { const t = await (await req('/about', { method: 'GET', cookie: {} })).text(); assert.match(t, /\[Operator name to be confirmed\]/) }
  { const t = await (await req('/method', { method: 'GET', cookie: {} })).text(); assert.match(t, /Secondary facts do not count towards the Score, for now/); assert.match(t, /No sourced data/); assert.doesNotMatch(t, /Not decided yet/) }
  { const t = await (await req('/idea/example-missing-data', { method: 'GET', cookie: {} })).text(); if (!/Not yet scored/.test(t)) { assert.match(t, /No sourced data/); assert.doesNotMatch(t, />Missing data</) } }
  { const x = await req('/robots.txt', { method: 'GET', cookie: {} }); assert.match(await x.text(), /Disallow: \/\s*$/m, 'robots still blocks all') }
  { const t = await (await req('/sitemap.xml', { method: 'GET', cookie: {} })).text(); assert.ok(!t.includes('/submit<'), 'no /submit in sitemap')
    assert.ok(!t.includes('/category/medicine-and-health<'), 'example-only category not in sitemap'); for (const m of t.matchAll(/<url>([\s\S]*?)<\/url>/g)) assert.match(m[1], /<lastmod>/, 'lastmod on every url') }
  { const x = await req('/og.png', { method: 'GET', cookie: {} }); assert.equal(x.status, 200); assert.match(x.headers.get('content-type') || '', /image\/png/) } }
{ // tables have captions
  for (const u of ['/method', '/legal/privacy-policy']) { const t = await (await req(u, { method: 'GET', cookie: {} })).text(); assert.equal((t.match(/<table/g) || []).length, (t.match(/<caption/g) || []).length, `${u} captions`) } }
r = await req('/legal/dpia', { method: 'GET', cookie: {} }); { const t = await r.text(); assert.equal(r.status, 200); assert.match(t, /DRAFT/); assert.match(t, /OPERATOR NAME AND ADDRESS, TODO/) }
r = await req('/legal/privacy-policy', { method: 'GET', cookie: {} }); assert.match(await r.text(), /href="\/legal\/dpia"/)
r = await req('/no-such-page', { method: 'GET', cookie: {} }); assert.equal(r.status, 404); { const t = await r.text(); assert.match(t, /We could not find that page/); assert.equal((t.match(/<meta name="robots"/g) || []).length, 1, 'one robots tag on 404'); assert.match(t, /<meta name="robots" content="noindex/) }
r = await req('/moderation', { method: 'GET', cookie: admin }); assert.match(await r.text(), /EXAMPLE e2e opinion point/, 'in moderation queue')
r = await req('/', { method: 'GET', cookie: {} }); assert.match(await r.text(), /Top \d+ by Big Ideas Score/)
r = await req('/category/medicine-and-health', { method: 'GET', cookie: {} }); assert.match(await r.text(), /Timeline/)
r = await req('/legal/childrens-code-assessment', { method: 'GET', cookie: {} }); { const t = await r.text(); for (let n = 1; n <= 15; n++) assert.match(t, new RegExp(`<h2[^>]*>${n}\\. `), `standard ${n}`) }
r = await req('/legal/online-safety-risk-assessment', { method: 'GET', cookie: {} }); assert.match(await r.text(), /class="table-scroll" role="region" aria-label="Online safety risk assessment table 1" tabindex="0"><table><caption>Online safety risk assessment: table 1<\/caption>/)
// Versioned method: every score links to its version; changing an in-use version's weights creates a NEW draft version and leaves it frozen.
{ const mv = (await db.query("select id, version from method_versions where status in ('trial','approved') order by id limit 1")).rows[0]
  r = await req(`/method/v/${mv.version}`, { method: 'GET', cookie: {} }); assert.equal(r.status, 200); assert.match(await r.text(), new RegExp(`Method v${mv.version.replace('.', '\\.')}`))
  r = await req('/method/v/999.9', { method: 'GET', cookie: {} }); assert.equal(r.status, 404)
  r = await req('/idea/example-scored-idea', { method: 'GET', cookie: {} }); assert.match(await r.text(), new RegExp(`href="/method/v/${mv.version}"`), 'score links to its method version')
  const before = (await db.query('select key, weight from method_versions_criteria where _parent_id=$1 order by _order', [mv.id])).rows
  const doc = await (await req(`/api/method-versions/${mv.id}?depth=0`, { method: 'GET', cookie: admin })).json()
  const crit = doc.criteria.map((c, n) => ({ ...c, weight: n === 0 ? c.weight + 1 : n === 1 ? c.weight - 1 : c.weight }))
  let newId
  try {
    r = await req(`/api/method-versions/${mv.id}`, { method: 'PATCH', cookie: admin, body: { criteria: crit } }); assert.equal(r.status, 200, 'weight change accepted (as a new version)')
    const after = (await db.query('select key, weight from method_versions_criteria where _parent_id=$1 order by _order', [mv.id])).rows
    assert.deepEqual(after, before, 'in-use version weights unchanged')
    const nv = (await db.query('select id, version, status, previous_version from method_versions where previous_version=$1 order by id desc limit 1', [mv.version])).rows[0]
    assert.ok(nv, 'new version created'); newId = nv.id; assert.equal(nv.status, 'draft')
    const nw = (await db.query('select weight from method_versions_criteria where _parent_id=$1 order by _order', [nv.id])).rows.map((x) => Number(x.weight))
    assert.deepEqual(nw, crit.map((c) => Number(c.weight)), 'new version has the new weights')
    r = await req(`/method/v/${nv.version}`, { method: 'GET', cookie: {} }); assert.equal(r.status, 404, 'draft version not public')
    r = await req(`/api/method-versions/${nv.id}`, { method: 'GET', cookie: {} }); assert.ok([403, 404].includes(r.status), 'draft hidden from the public API')
    r = await req('/api/method-versions?limit=100', { method: 'GET', cookie: {} }); assert.ok(!(await r.json()).docs.some((d) => d.status === 'draft'), 'no drafts in the public API list')
    r = await req(`/api/method-versions/${nv.id}`, { method: 'GET', cookie: admin }); assert.equal(r.status, 200, 'staff can read drafts')
    r = await req(`/api/method-versions/${mv.id}`, { method: 'PATCH', cookie: admin, body: { status: 'draft' } }); assert.equal(r.status, 400, 'published version cannot go back to draft'); assert.match(await r.text(), /cannot go back to draft/)
    r = await req('/method', { method: 'GET', cookie: {} }); assert.doesNotMatch(await r.text(), new RegExp(`>v${nv.version.replace('.', '\\.')}<`), 'draft not in public changelog')
  } finally { if (newId) await db.query('delete from method_versions where id=$1', [newId]) }
}
// Who invented X: a seeded UNCONFIRMED fact must not render.
{ const ex = (await db.query("select id from ideas where slug='example-scored-idea'")).rows[0]
  const f = (await db.query("insert into facts (idea_id, field, value, source_url, source_type, checked_on, status, updated_at, created_at) values ($1, 'e2e_unconfirmed', 'EXAMPLE-UNCONFIRMED-MARKER', 'https://example.test/x', 'official', now(), 'unconfirmed', now(), now()) returning id", [ex.id])).rows[0].id
  try { r = await req('/who-invented/example-scored-idea', { method: 'GET', cookie: {} }); assert.equal(r.status, 200); const t = await r.text()
    assert.match(t, /Who invented/); { const ti = t.match(/<title>([^<]*)<\/title>/)[1].replace(/&amp;/g, '&'); assert.ok(ti.length <= 60, `who-invented title too long: ${ti}`) } assert.doesNotMatch(t, /EXAMPLE-UNCONFIRMED-MARKER/, 'unconfirmed fact hidden'); assert.match(t, /noindex/) } finally { await db.query('delete from facts where id=$1', [f]) } }
// Score vs crowd: from the DB, People's rank labelled Opinion, honest empty states.
r = await req('/score-vs-crowd', { method: 'GET', cookie: {} }); assert.equal(r.status, 200)
{ const t = (await r.text()).replace(/<!-- -->/g, ''); assert.match(t, /People’s rank: top 50 <span class="tag opinion">Opinion<\/span>/); assert.match(t, /Underrated by the crowd/)
  assert.doesNotMatch(t, /EXAMPLE|example-scored-idea/, 'example ideas left out') }
// Freshness + link check: a seeded dead URL is reported on /data-quality.
{ const http = await import('node:http'), { execFile } = await import('node:child_process'), { promisify } = await import('node:util')
  const srv = http.createServer((q, s) => { s.writeHead(q.url.startsWith('/dead') ? 404 : 200); s.end('x') }); await new Promise((ok) => srv.listen(0, '127.0.0.1', ok))
  const base = `http://127.0.0.1:${srv.address().port}/`, dead = `${base}dead-e2e`
  const ex = (await db.query("select id from ideas where slug='example-scored-idea'")).rows[0]
  const f = (await db.query("insert into facts (idea_id, field, value, source_url, source_type, checked_on, status, updated_at, created_at) values ($1, 'e2e_dead_link', 'EXAMPLE', $2, 'official', now() - interval '400 days', 'unconfirmed', now(), now()) returning id", [ex.id, dead])).rows[0].id
  try {
    // async on purpose: a sync call would block this process's test server and the check would time out.
    const { stdout: out } = await promisify(execFile)(process.execPath, ['scripts/linkcheck.mjs', '--only', base, '--no-files'], { encoding: 'utf8' }); assert.match(out, /1 need a manual check/)
    r = await req('/data-quality?examples=1', { method: 'GET', cookie: admin }); const t = (await r.text()).replace(/<!-- -->/g, '')
    assert.ok(t.includes(dead), 'dead URL listed'); assert.match(t, /Dead or error \(404\)/); assert.match(t, /e2e_dead_link \(fact \d+\)<\/a><\/td><td><a[^>]*>[^<]*<\/a><\/td><td>\d/, 'stale fact listed')
    r = await req('/data-quality', { method: 'GET', cookie: {} }); assert.equal(r.status, 404, 'report is staff only')
  } finally { await db.query('delete from facts where id=$1', [f]); await db.query('delete from source_checks where url like $1', [base + '%']); srv.close() }
}
// OWID embed: staff-only field, allow-listed host, CC BY credit, click-to-load (no iframe in the HTML).
{ const ex = (await db.query("select id from ideas where slug='example-scored-idea'")).rows[0]
  r = await req(`/api/ideas/${ex.id}`, { method: 'PATCH', cookie: admin, body: { owidCharts: [{ url: 'https://evil.test/grapher/x', title: 'Bad' }] } }); assert.equal(r.status, 400, 'non-OWID host refused')
  r = await req(`/api/ideas/${ex.id}`, { method: 'PATCH', cookie: admin, body: { owidCharts: [{ url: 'https://ourworldindata.org/grapher/e2e-example-chart', title: 'EXAMPLE e2e chart' }] } }); assert.equal(r.status, 200)
  try { r = await req('/idea/example-scored-idea', { method: 'GET', cookie: {} }); const t = (await r.text()).replace(/<!-- -->/g, '')
    assert.match(t, /Our World in Data, licensed under <a href="https:\/\/creativecommons.org\/licenses\/by\/4.0\/"/); assert.match(t, /Load chart: EXAMPLE e2e chart/); assert.doesNotMatch(t, /<iframe/, 'nothing loads before the click')
  } finally { await req(`/api/ideas/${ex.id}`, { method: 'PATCH', cookie: admin, body: { owidCharts: [] } }) } }
// Teachers' pack: public, printable, published ideas only.
r = await req('/teachers', { method: 'GET', cookie: {} }); assert.equal(r.status, 200); { const t = await r.text(); assert.match(t, /Rank the inventions/); assert.match(t, /Print this pack/); assert.match(t, /EXAMPLE/) }
r = await req('/peoples-rank', { method: 'GET', cookie: {} }); assert.match(await r.text(), /Movers in the last 30 days/)
// Round 10: duplicate check (published only, titles+links only, rate-limited) and suggest a source or correction.
{ const ex = (await db.query("select id from ideas where slug='example-scored-idea'")).rows[0]
  const hid = (await db.query("insert into ideas (title, slug, type, status, is_example, updated_at, created_at) values ('EXAMPLE e2e hidden draft zebracorn', 'e2e-hidden-zebracorn', 'user_submitted', 'draft', true, now(), now()) returning id")).rows[0].id
  const f = (await db.query("insert into facts (idea_id, field, value, source_url, source_type, checked_on, status, updated_at, created_at) values ($1, 'e2e_correction_target', 'EXAMPLE', 'https://example.org/e2e', 'official', now(), 'confirmed', now(), now()) returning id", [ex.id])).rows[0].id
  const uf = (await db.query("insert into facts (idea_id, field, value, source_url, source_type, checked_on, status, updated_at, created_at) values ($1, 'e2e_unconfirmed2', 'EXAMPLE', 'https://example.org/e2e', 'official', now(), 'unconfirmed', now(), now()) returning id", [ex.id])).rows[0].id
  const me = (await db.query('select id from users where email=$1', [EMAIL])).rows[0].id
  try {
    r = await req('/actions/similar?q=zebracorn', { method: 'GET', cookie: {} }); assert.deepEqual((await r.json()).hits, [], 'draft ideas never match')
    r = await req('/actions/similar?q=example%20scored', { method: 'GET', cookie: {} }); { const h = (await r.json()).hits; assert.ok(h.some((x) => x.slug === 'example-scored-idea')); for (const x of h) assert.deepEqual(Object.keys(x).sort(), ['slug', 'title'], 'titles and links only') }
    const sh = { 'cf-connecting-ip': '10.0.0.77' }
    { let last = 200; for (let k = 0; k < 61; k++) { const x = await fetch(BASE + '/actions/similar?q=abc', { headers: { 'user-agent': UA, 'cf-connecting-ip': '10.0.0.77' } }); last = x.status } assert.equal(last, 429, 'similar is rate-limited') }
    r = await req('/idea/example-scored-idea', { method: 'GET', cookie: {} }); assert.match(await r.text(), new RegExp(`href="/suggest/${f}"`), 'suggest link on public fact')
    r = await req(`/suggest/${f}`, { method: 'GET', cookie: {} }); { const t = await r.text(); assert.equal(r.status, 200); assert.match(t, /Sign in to suggest/); assert.match(t, /never published automatically/); assert.match(t, /noindex/) }
    r = await req(`/suggest/${uf}`, { method: 'GET', cookie: {} }); assert.equal(r.status, 404, 'unconfirmed fact has no suggest page')
    r = await req('/actions/correction', { cookie: {}, body: { factId: f, note: 'EXAMPLE anonymous note' } }); assert.equal(r.status, 401, 'sign-in required')
    r = await fetch(BASE + '/actions/correction', { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://evil.test', cookie: Object.entries(jar).map(([k, v]) => `${k}=${v}`).join('; ') }, body: JSON.stringify({ factId: f, note: 'EXAMPLE csrf note' }) }); assert.equal(r.status, 403, 'CSRF blocked')
    r = await req('/actions/correction', { body: { factId: uf, note: 'EXAMPLE note on unconfirmed' } }); assert.equal(r.status, 404)
    r = await req('/actions/correction', { body: { factId: f, note: 'EXAMPLE bad link', sourceUrl: 'javascript:alert(1)' } }); assert.equal(r.status, 400)
    r = await req('/actions/correction', { body: { factId: f, note: 'EXAMPLE the date should be checked', sourceUrl: 'https://example.org/e2e-better', status: 'used_as_lead' } }); assert.equal(r.status, 200)
    await db.query("update users set age_band='13-17' where id=$1", [me])
    r = await req('/actions/correction', { body: { factId: f, note: 'EXAMPLE note from an under-18 member' } }); assert.equal(r.status, 200)
    await db.query("update users set age_band='18+' where id=$1", [me])
    const rows = (await db.query('select status, from_minor, source_url from fact_corrections where fact_id=$1 order by id', [f])).rows
    assert.deepEqual(rows.map((x) => [x.status, x.from_minor]), [['pending', false], ['pending', true]], 'always pending; minors flagged')
    assert.equal((await db.query('select value, source_url from facts where id=$1', [f])).rows[0].source_url, 'https://example.org/e2e', 'fact never changed')
    r = await req('/api/fact-corrections', { method: 'GET' }); assert.ok(r.status === 403 || (await r.json()).docs?.length === 0, 'members cannot read the queue')
    r = await req('/api/fact-corrections', { body: { fact: f, user: me, note: 'EXAMPLE direct api' } }); assert.notEqual(r.status, 201, 'no direct API create')
    r = await req('/moderation', { method: 'GET', cookie: admin }); assert.match((await r.text()).replace(/<!-- -->/g, ''), /Source or correction suggestions \(2\)/)
    r = await req('/actions/report', { body: { targetCollection: 'facts', targetId: String(f), reason: 'other', details: 'EXAMPLE e2e fact report' } }); assert.equal(r.status, 200, 'facts can be reported')
    r = await req('/actions/report', { body: { targetCollection: 'facts', targetId: String(uf), reason: 'other', details: 'EXAMPLE e2e fact report' } }); assert.equal(r.status, 404)
    await db.query("delete from rate_limit_events where key like 'correction:%'")
    { let last = 200; for (let k = 0; k < 6; k++) { last = (await req('/actions/correction', { body: { factId: f, note: 'EXAMPLE rate limit note' } })).status } assert.equal(last, 429, 'corrections rate-limited') }
  } finally {
    await db.query("update users set age_band='18+' where id=$1", [me])
    await db.query("delete from reports where target_collection='facts' and details like 'EXAMPLE%'")
    await db.query("delete from rate_limit_events where key like 'correction:%' or key like 'similar:10.0.0.77'")
    await db.query('delete from facts where id = any($1)', [[f, uf]]); await db.query('delete from ideas where id=$1', [hid])
  }
}
console.log('e2e: all checks passed')
await db.end()
