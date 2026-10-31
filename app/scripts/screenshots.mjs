// Screenshot script. UA contains "bot" so these visits are never counted in stats.
import { chromium } from '@playwright/test'
import fs from 'node:fs'
const BASE = 'http://localhost:3210', OUT = '../screenshots'
const UA = 'Mozilla/5.0 (X11; Linux x86_64) thebigideas-screenshot-bot/1.0'
const b = await chromium.launch()
const ctx = await b.newContext({ userAgent: UA, viewport: { width: 1280, height: 900 } })
const pg = await ctx.newPage()
const shots = [['01-home', '/'], ['02-category', '/category/medicine-and-health'], ['03-idea', '/idea/example-scored-idea'],
  ['03b-idea-missing-data', '/idea/example-missing-data'], ['04-method', '/method'], ['05-submit', '/submit'], ['06-new-ideas', '/new-ideas']]
for (const [n, u] of shots) { await pg.goto(BASE + u, { waitUntil: 'networkidle' }); await pg.screenshot({ path: `${OUT}/${n}.png`, fullPage: true }) }
const creds = Object.fromEntries(fs.readFileSync('.local-admin-credentials', 'utf8').trim().split('\n').map((l) => l.split(/=(.*)/s).slice(0, 2)))
await pg.goto(BASE + '/admin/login', { waitUntil: 'networkidle' })
await pg.fill('input[name="email"]', creds.email); await pg.fill('input[name="password"]', creds.password)
await pg.click('button[type="submit"]'); await pg.waitForURL(/\/admin(?!\/login)/); await pg.waitForLoadState('networkidle')
await pg.screenshot({ path: `${OUT}/07-admin-dashboard.png`, fullPage: true })
await pg.goto(BASE + '/admin/collections/method-versions/1', { waitUntil: 'networkidle' })
await pg.screenshot({ path: `${OUT}/08-admin-method-version.png`, fullPage: true })
await pg.goto(BASE + '/admin/collections/categories', { waitUntil: 'networkidle' })
await pg.screenshot({ path: `${OUT}/09-admin-categories.png`, fullPage: true })
await b.close(); console.log('ok')
