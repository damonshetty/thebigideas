// Round 10 screenshots (desktop 1280 and mobile 375): duplicate check, suggest a correction (signed out / signed in / sent),
// report a fact, and the staff queue. Local only. Creates one EXAMPLE suggestion via the admin account, removed at the end.
import { chromium } from '@playwright/test'
import fs from 'node:fs'
import pg from 'pg'
const BASE = 'http://localhost:3210', OUT = '../docs/screenshots/round10', UA = 'Mozilla/5.0 (X11; Linux x86_64) thebigideas-screenshot-bot/1.0'
const cred = Object.fromEntries(fs.readFileSync('.local-admin-credentials', 'utf8').trim().split('\n').map((l) => l.split(/=(.*)/s).slice(0, 2)))
const db = new pg.Client({ connectionString: fs.readFileSync('.env', 'utf8').match(/DATABASE_URL=(.*)/)[1] }); await db.connect()
const b = await chromium.launch()
for (const [tag, vp] of [['desk', { width: 1280, height: 900 }], ['m375', { width: 375, height: 800 }]]) {
  const ctx = await b.newContext({ userAgent: UA, viewport: vp }), p = await ctx.newPage()
  const go = (u) => p.goto(BASE + u, { waitUntil: 'networkidle' }), shot = (n, full = true) => p.screenshot({ path: `${OUT}/${tag}-${n}.png`, fullPage: full })
  await go('/submit'); await p.fill('#title', 'exampel scored'); await p.waitForSelector('.similar li'); await p.locator('.similar').scrollIntoViewIfNeeded(); await shot('01-submit-duplicate-check', false)
  await go('/idea/example-scored-idea'); await p.locator('a.fix-link').first().scrollIntoViewIfNeeded(); await shot('02-idea-fact-suggest-link', false)
  await go('/suggest/1'); await shot('03-suggest-signed-out')
  await p.click('text=Report this fact'); await shot('04-report-fact')
  await go('/admin/login'); await p.fill('input[name="email"]', cred.email); await p.fill('input[name="password"]', cred.password)
  await p.click('button[type="submit"]'); await p.waitForURL(/\/admin(?!\/login)/)
  await go('/suggest/1'); await shot('05-suggest-signed-in')
  await p.fill('#sourceUrl', 'https://example.org/EXAMPLE-better-source'); await p.fill('#note', 'EXAMPLE screenshot suggestion: please check the year against the primary source.')
  await p.click('text=Send suggestion'); await p.waitForSelector('text=moderation queue'); await shot('06-suggest-sent')
  await go('/moderation'); await p.locator('h2', { hasText: 'Source or correction suggestions' }).scrollIntoViewIfNeeded(); await shot('07-moderation-queue', false)
  await ctx.close()
}
await b.close()
await db.query("delete from fact_corrections where note like 'EXAMPLE screenshot%'"); await db.query("delete from rate_limit_events where key like 'correction:%'")
await db.end(); console.log('ok', fs.readdirSync(OUT).join(' '))
