import { test } from 'node:test'
import assert from 'node:assert/strict'
import { NextRequest } from 'next/server'
import { PORTFOLIO_BLOCKED_ACTIONS, PORTFOLIO_MESSAGE, portfolioBlocks, portfolioGuard, portfolioMode, portfolioRefusal } from '../src/lib/portfolio'
import { proxy } from '../src/proxy'
import { ideasRead, publishedContentOrStaff } from '../src/lib/access'
import { Facts } from '../src/collections/Facts'
import { searchIdeas } from '../src/lib/search'

const ON = { PORTFOLIO_MODE: 'true' }, OFF = {}
const withMode = async (on: boolean, fn: () => unknown) => {
  const prev = process.env.PORTFOLIO_MODE
  if (on) process.env.PORTFOLIO_MODE = 'true'; else delete process.env.PORTFOLIO_MODE
  try { return await fn() } finally { if (prev === undefined) delete process.env.PORTFOLIO_MODE; else process.env.PORTFOLIO_MODE = prev }
}
const post = (path: string, headers: Record<string, string> = {}) => new NextRequest(`http://localhost:3210${path}`, { method: 'POST', headers: { origin: 'http://localhost:3210', ...headers } })

test('portfolio mode is off by default and only on for exactly "true"', () => {
  assert.equal(portfolioMode(OFF), false)
  for (const v of ['1', 'yes', 'TRUE', 'on', '']) assert.equal(portfolioMode({ PORTFOLIO_MODE: v }), false, v)
  assert.equal(portfolioMode(ON), true)
})

test('portfolio mode refuses sign-up, sign-in, voting, comments and submissions; off allows them', () => {
  for (const a of ['signup', 'vote', 'comment', 'argument', 'submit', 'correction', 'report', 'forgot-password']) {
    assert.ok(PORTFOLIO_BLOCKED_ACTIONS.includes(a), a)
    assert.equal(portfolioBlocks('POST', `/actions/${a}`, ON), true, a)
    assert.equal(portfolioBlocks('POST', `/actions/${a}`, OFF), false, a)
  }
  for (const p of ['/api/users/login', '/api/users', '/api/users/forgot-password', '/api/comments', '/api/votes', '/api/graphql']) {
    assert.equal(portfolioBlocks('POST', p, ON), true, p); assert.equal(portfolioBlocks('POST', p, OFF), false, p)
  }
  assert.equal(portfolioBlocks('PATCH', '/api/ideas/1', ON), true)
  assert.equal(portfolioBlocks('POST', '/api/users/logout', ON), false, 'signing out still works')
  for (const a of ['account/export', 'account/delete']) assert.equal(portfolioBlocks('POST', `/actions/${a}`, ON), false, `${a} (data rights) stays on`)
  assert.equal(portfolioBlocks('GET', '/', ON), false); assert.equal(portfolioBlocks('GET', '/api/ideas', ON), false)
})

test('the refusal is polite, 403 and noindex, as JSON or HTML', async () => {
  const j = portfolioRefusal(true)
  assert.equal(j.status, 403); assert.match(j.headers.get('x-robots-tag') || '', /noindex/)
  const body = await j.json(); assert.equal(body.ok, false); assert.equal(body.error, PORTFOLIO_MESSAGE); assert.match(body.error, /^Sorry, this is turned off/)
  const h = portfolioRefusal(false)
  assert.equal(h.status, 403); assert.match(h.headers.get('content-type') || '', /text\/html/)
  const html = await h.text(); assert.match(html, /<meta name="robots" content="noindex, nofollow">/); assert.match(html, /portfolio mode/)
  assert.equal(portfolioGuard(new Request('http://localhost:3210/actions/vote', { method: 'POST' }), OFF), null)
  assert.equal(portfolioGuard(new Request('http://localhost:3210/actions/vote', { method: 'POST' }), ON)?.status, 403)
})

test('proxy: on refuses writes before any handler runs; off passes them to the CSRF check and handler', async () => {
  await withMode(true, async () => {
    const r = proxy(post('/actions/vote')); assert.equal(r.status, 403); assert.match(await r.text(), /portfolio mode/)
    const l = proxy(post('/api/users/login', { 'content-type': 'application/json' })); assert.equal(l.status, 403); assert.equal((await l.json()).portfolioMode, true)
    assert.equal(proxy(post('/actions/signup', { accept: 'application/json' })).headers.get('content-type')?.includes('json'), true)
    assert.equal(proxy(new NextRequest('http://localhost:3210/api/ideas')).headers.get('x-middleware-next'), '1')
  })
  await withMode(false, async () => {
    assert.equal(proxy(post('/actions/vote')).headers.get('x-middleware-next'), '1')
    assert.equal(proxy(post('/api/users/login')).headers.get('x-middleware-next'), '1')
    assert.equal(proxy(post('/actions/vote', { origin: 'https://evil.example' })).status, 403, 'CSRF check still applies')
  })
})

test('access: on shows only confirmed, non-EXAMPLE published ideas to everyone; off keeps the normal rules', async () => {
  const queries: string[] = []
  const req = (user: any, ids: number[] = []) => ({ user, payload: { db: { pool: { query: async (sql: string) => { queries.push(sql); return { rows: ids.map((id) => ({ id })) } } } } } })
  const admin = { roles: ['admin'] }
  await withMode(true, async () => {
    for (const u of [null, admin]) {
      const w: any = await ideasRead({ req: req(u) } as any)
      assert.deepEqual(w, { and: [{ status: { equals: 'published' } }, { isExample: { not_equals: true } }, { id: { in: [-1] } }] }, 'none confirmed: matches nothing')
    }
    const w2: any = await ideasRead({ req: req(null, [7, 9]) } as any)
    assert.deepEqual(w2.and[2], { id: { in: [7, 9] } })
    assert.match(queries[0], /f\.status = 'confirmed'/); assert.match(queries[0], /is_example IS NOT TRUE/); assert.match(queries[0], /i\.status = 'published'/)
    const f: any = (Facts.access!.read as any)({ req: { user: admin } })
    assert.deepEqual(f.and.find((x: any) => x['idea.isExample']), { 'idea.isExample': { not_equals: true } })
    assert.deepEqual(f.and[0], { status: { equals: 'confirmed' } })
    assert.deepEqual((publishedContentOrStaff as any)({ req: { user: admin } }), { id: { in: [-1] } }, 'comments and opinions hidden, even from staff')
  })
  await withMode(false, async () => {
    assert.equal(await ideasRead({ req: req(admin) } as any), true)
    assert.deepEqual(await ideasRead({ req: req(null) } as any), { status: { in: ['published'] } })
    assert.equal((Facts.access!.read as any)({ req: { user: admin } }), true)
    assert.deepEqual((publishedContentOrStaff as any)({ req: { user: null } }), { status: { equals: 'published' } })
  })
})

test('search: on adds the confirmed-fact and non-EXAMPLE filter; off does not', async () => {
  let sql = ''
  const db = { query: async (s: string) => { sql = s; return { rows: [] } } }
  await searchIdeas(db, 'penicillin', 20, true)
  assert.match(sql, /i\.is_example IS NOT TRUE AND EXISTS \(SELECT 1 FROM facts pf WHERE pf\.idea_id = i\.id AND pf\.status = 'confirmed'/)
  await searchIdeas(db, 'penicillin', 20, false)
  assert.doesNotMatch(sql, /is_example IS NOT TRUE/); assert.match(sql, /WHERE i\.status = 'published'/)
})
