import { test } from 'node:test'
import assert from 'node:assert/strict'
import { NextRequest } from 'next/server'
import { buildCsp, cspHeaderName } from '../src/lib/csp'
import { proxy } from '../src/proxy'
import { sitemapStaticPaths } from '../src/lib/sitemapPaths'
import { rankingItemListLd } from '../src/lib/seo'
test('CSP: Report-Only by default; nonce for pages; looser rule only for /admin; OWID is the only frame', () => {
  assert.equal(cspHeaderName({}), 'Content-Security-Policy-Report-Only')
  assert.equal(cspHeaderName({ TBI_CSP_ENFORCE: 'on' }), 'Content-Security-Policy')
  const page = buildCsp({ nonce: 'abc' })
  assert.match(page, /script-src 'self' 'nonce-abc' https:\/\/www\.googletagmanager\.com(;|$)/)
  assert.doesNotMatch(page, /unsafe-inline' 'nonce|script-src[^;]*unsafe-(inline|eval)/)
  assert.match(page, /connect-src 'self' https:\/\/www\.googletagmanager\.com https:\/\/\*\.google-analytics\.com https:\/\/\*\.analytics\.google\.com https:\/\/analytics\.google\.com/)
  for (const d of ["default-src 'self'", 'frame-src https://ourworldindata.org;', "frame-ancestors 'none'", "object-src 'none'", "base-uri 'self'", "form-action 'self'", "connect-src 'self'"]) assert.ok(page.includes(d), d)
  const admin = buildCsp({ admin: true })
  assert.match(admin, /script-src 'self' 'unsafe-inline'(;|$)/)
  assert.doesNotMatch(admin, /googletagmanager|google-analytics|analytics\.google/)
  assert.match(buildCsp({ nonce: 'n', turnstile: true }), /challenges\.cloudflare\.com/)
})
test('proxy: every page gets the CSP header and a matching nonce on the request', () => {
  const r = proxy(new NextRequest('http://localhost:3210/ranking'))
  const h = r.headers.get('content-security-policy-report-only')!
  assert.match(h, /'nonce-[A-Za-z0-9+/=]+'/)
  const nonce = h.match(/'nonce-([^']+)'/)![1]
  assert.equal(r.headers.get('x-middleware-request-x-nonce'), nonce)
  assert.notEqual(nonce, proxy(new NextRequest('http://localhost:3210/ranking')).headers.get('x-middleware-request-x-nonce'))
  assert.match(proxy(new NextRequest('http://localhost:3210/admin')).headers.get('content-security-policy-report-only')!, /'unsafe-inline'/)
})
test('sitemap: portfolio mode lists only read-only pages with content', () => {
  const pf = sitemapStaticPaths({ portfolio: true, hasIdeas: false })
  assert.deepEqual(pf, ['/', '/ranking', '/method'])
  for (const off of ['/peoples-rank', '/score-vs-crowd', '/new-ideas', '/changes', '/submit', '/signup', '/login', '/teachers']) assert.ok(!pf.includes(off), off)
  assert.ok(sitemapStaticPaths({ portfolio: true, hasIdeas: true }).includes('/teachers'))
  const normal = sitemapStaticPaths({ portfolio: false, hasIdeas: false })
  assert.ok(normal.includes('/peoples-rank') && !normal.includes('/changes'))
})
test('ItemList: real ranked ideas only, in order; none when empty or EXAMPLE-only', () => {
  assert.equal(rankingItemListLd('R', '/ranking', []), null)
  assert.equal(rankingItemListLd('R', '/ranking', [{ title: 'Ex', slug: 'example-x', isExample: true }]), null)
  const ld: any = rankingItemListLd('R', '/ranking', [{ title: 'Penicillin', slug: 'penicillin' }, { title: 'Ex', slug: 'ex', isExample: true }, { title: 'Insulin', slug: 'insulin' }])
  assert.equal(ld['@type'], 'ItemList'); assert.equal(ld.numberOfItems, 2)
  assert.deepEqual(ld.itemListElement.map((e: any) => [e.position, e.name]), [[1, 'Penicillin'], [2, 'Insulin']])
  assert.match(ld.itemListElement[0].url, /\/idea\/penicillin$/)
})
