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
  ['12-forgot-password', '/forgot-password'], ['13-peoples-rank', '/peoples-rank'], ['14-legal-guidelines', '/legal/community-guidelines'], ['19-legal-privacy', '/legal/privacy-policy'], ['20-legal-osa-children', '/legal/online-safety-risk-assessment']]) { await go(pg, u); await shot(pg, n) }
await go(pg, '/idea/example-scored-idea'); await pg.click('text=Report this idea'); await pg.selectOption('select[name=reason]', 'other'); await shot(pg, '15-report-form')
await go(pg, '/admin/login'); await shot(pg, '16-admin-login')
// Admin
const cred = Object.fromEntries(fs.readFileSync('.local-admin-credentials', 'utf8').trim().split('\n').map((l) => l.split(/=(.*)/s).slice(0, 2)))
await pg.fill('input[name="email"]', cred.email); await pg.fill('input[name="password"]', cred.password)
await pg.click('button[type="submit"]'); await pg.waitForURL(/\/admin(?!\/login)/); await pg.waitForLoadState('networkidle')
await shot(pg, '07-admin-dashboard')
await go(pg, '/admin/collections/method-versions/1'); await shot(pg, '08-admin-method-version')
await go(pg, '/admin/collections/categories'); await shot(pg, '09-admin-categories')
await go(pg, '/moderation'); await shot(pg, '17-moderation-queue')
// Approve the pending EXAMPLE comment through the queue, then show it on the idea page
const row = pg.locator('tr', { hasText: 'EXAMPLE comment from a test member' })
if (await row.count()) { await row.locator('button', { hasText: 'Approve' }).click(); await pg.waitForLoadState('networkidle') }
await shot(pg, '18-moderation-after-approve')
await go(pg, '/idea/example-scored-idea'); await shot(pg, '03-idea-with-comments')
await b.close(); console.log('ok')
