// Screenshot script. UA contains "bot" so these visits are never counted in stats.
// Run scripts/e2e.mjs first so the moderation queue has EXAMPLE items.
import { chromium } from '@playwright/test'
import fs from 'node:fs'
const BASE = 'http://localhost:3210', OUT = '../screenshots'
const UA = 'Mozilla/5.0 (X11; Linux x86_64) thebigideas-screenshot-bot/1.0'
const b = await chromium.launch()
const shot = async (pg, n) => pg.screenshot({ path: `${OUT}/${n}.png`, fullPage: true })
const go = async (pg, u) => pg.goto(BASE + u, { waitUntil: 'networkidle' })
// Public, signed out
let ctx = await b.newContext({ userAgent: UA, viewport: { width: 1280, height: 900 } }); let pg = await ctx.newPage()
for (const [n, u] of [['01-home', '/'], ['02-category', '/category/medicine-and-health'], ['03b-idea-missing-data', '/idea/example-missing-data'],
  ['04-method', '/method'], ['05-submit', '/submit'], ['06-new-ideas', '/new-ideas'], ['10-signup', '/signup'], ['11-login', '/login'],
  ['12-forgot-password', '/forgot-password'], ['13-peoples-rank', '/peoples-rank'], ['14-legal-guidelines', '/legal/community-guidelines'], ['19-legal-privacy', '/legal/privacy-policy'], ['20-legal-osa-children', '/legal/online-safety-risk-assessment'], ['22-search', '/search?q=exampel%20scord'], ['23-legal-complaints', '/legal/complaints'], ['24-legal-young-people', '/legal/young-people'], ['25-legal-childrens-code', '/legal/childrens-code-assessment'], ['26-ranking', '/ranking'], ['39-not-found', '/no-such-page'], ['40-legal-dpia', '/legal/dpia']]) { await go(pg, u); await shot(pg, n) }
await go(pg, '/idea/example-scored-idea'); await pg.click('text=Report this idea'); await pg.locator('div.report.open').locator('select[name=reason]').selectOption('other'); await shot(pg, '15-report-form')
await go(pg, '/admin/login'); await shot(pg, '16-admin-login')
// Admin
const cred = Object.fromEntries(fs.readFileSync('.local-admin-credentials', 'utf8').trim().split('\n').map((l) => l.split(/=(.*)/s).slice(0, 2)))
await pg.fill('input[name="email"]', cred.email); await pg.fill('input[name="password"]', cred.password)
await pg.click('button[type="submit"]'); await pg.waitForURL(/\/admin(?!\/login)/); await pg.waitForLoadState('networkidle')
await shot(pg, '07-admin-dashboard')
// Draft previews of real research imports (staff only; not public)
for (const [n, slug] of [['35-draft-public-key-cryptography', 'public-key-cryptography'], ['36-draft-ac-electrical-power-transmission', 'ac-electrical-power-transmission'], ['37-draft-penicillin', 'penicillin']]) {
  const r = await pg.goto(`${BASE}/idea/${slug}?preview=1`, { waitUntil: 'networkidle' }); if (r.ok()) await shot(pg, n) }
await go(pg, '/data-quality'); await shot(pg, '38-data-quality')
await go(pg, '/account'); await shot(pg, '27-account')
await go(pg, '/admin/collections/method-versions/1'); await shot(pg, '08-admin-method-version')
await go(pg, '/admin/collections/categories'); await shot(pg, '09-admin-categories')
await go(pg, '/moderation'); await shot(pg, '17-moderation-queue')
// Approve the pending EXAMPLE comment through the queue, then show it on the idea page
const row = pg.locator('tr', { hasText: 'EXAMPLE comment from a test member' })
if (await row.count()) { await row.locator('button', { hasText: 'Approve' }).click(); await pg.waitForLoadState('networkidle') }
await shot(pg, '18-moderation-after-approve')
await go(pg, '/idea/example-scored-idea'); await shot(pg, '03-idea-with-comments')
await b.close(); console.log('ok')
{ const b2 = await chromium.launch(); const m = await b2.newPage({ userAgent: 'thebigideas-shot-bot/1.0', viewport: { width: 375, height: 800 } })
  for (const [n, u] of [['m375-method', '/method'], ['m375-idea', '/idea/example-scored-idea'], ['m375-home', '/']]) { await m.goto(BASE + u, { waitUntil: 'networkidle' }); await m.screenshot({ path: `../screenshots/${n}.png`, fullPage: true }) }
  await b2.close() }
{ const b3 = await chromium.launch(); const c3 = await b3.newContext({ userAgent: UA, viewport: { width: 1280, height: 900 } }); const q = await c3.newPage()
  await go(q, '/idea/example-scored-idea'); await q.click('text=Show citation and link snippet'); await shot(q, '28-idea-cite-credits-history')
  await go(q, '/category/medicine-and-health'); await q.click('text=Show as a chart'); await q.waitForSelector('.tl-chart svg'); await shot(q, '29-category-timeline-chart')
  await go(q, '/submit'); await q.fill('#title', 'exampel scored'); await q.waitForSelector('.similar'); await q.click('text=Check prior art'); await shot(q, '30-submit-similar-prior-art')
  await go(q, '/legal/childrens-code-assessment'); await shot(q, '31-childrens-code-assessment')
  await go(q, '/idea/example-scored-idea'); await q.click('text=Show as a graph'); await q.waitForSelector('.graph canvas'); await q.locator('#built-on').scrollIntoViewIfNeeded(); await q.screenshot({ path: `${OUT}/32-built-on-graph.png` })
  await q.evaluate(() => document.getElementById('for-against').scrollIntoView()); await q.screenshot({ path: `${OUT}/33-for-against.png` })
  await q.keyboard.press('Control+k'); await q.fill('#pal-q', 'exampel'); await q.waitForSelector('#pal-list li'); await q.keyboard.press('ArrowDown'); await q.screenshot({ path: `${OUT}/34-search-palette.png` })
  const m = await (await b3.newContext({ userAgent: UA, viewport: { width: 375, height: 800 } })).newPage()
  await m.goto(BASE + '/', { waitUntil: 'networkidle' }); await m.click('.menu-btn'); await m.screenshot({ path: `${OUT}/m375-menu-open.png` })
  for (const [n, u] of [['m375-submit', '/submit'], ['m375-category', '/category/medicine-and-health'], ['m375-legal-osa', '/legal/online-safety-risk-assessment'], ['m375-idea-for-against', '/idea/example-scored-idea']]) { await m.goto(BASE + u, { waitUntil: 'networkidle' }); await m.screenshot({ path: `${OUT}/${n}.png`, fullPage: true }) }
  await b3.close(); console.log('ok extra') }
