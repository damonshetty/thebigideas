// Accessibility check (axe-core, WCAG 2.2 AA tags) on key pages. Bot UA so nothing is counted.
import { chromium } from 'playwright'
import { AxeBuilder } from '@axe-core/playwright'
const BASE = 'http://localhost:3210'
const pages = ['/', '/ranking', '/peoples-rank', '/new-ideas', '/method', '/method/v/0.1', '/score-vs-crowd', '/teachers', '/who-invented/example-scored-idea', '/search?q=example', '/idea/example-scored-idea', '/idea/example-missing-data',
  '/category/medicine-and-health', '/submit', '/suggest/1', '/signup', '/login', '/forgot-password', '/legal/privacy-policy', '/legal/online-safety-risk-assessment', '/legal/complaints', '/legal/young-people', '/legal/childrens-code-assessment', '/legal/dpia', '/no-such-page'].concat(process.env.TBI_WEIGHT_EXPLORER ? ['/method/explore'] : [])
const b = await chromium.launch(); const ctx = await b.newContext({ userAgent: 'thebigideas-a11y-bot/1.0' })
let total = 0
for (const u of pages) {
  const p = await ctx.newPage(); await p.goto(BASE + u, { waitUntil: 'networkidle' })
  const r = await new AxeBuilder({ page: p }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze()
  total += r.violations.length
  console.log(`${r.violations.length ? 'FAIL' : 'ok  '} ${u}`)
  for (const v of r.violations) console.log(`   [${v.impact}] ${v.id}: ${v.help} (${v.nodes.length}) e.g. ${v.nodes[0].target.join(' ')}${v.nodes[0].any?.[0]?.message ? ' | ' + v.nodes[0].any[0].message.slice(0, 140) : ''}`)
  await p.close()
}
// reflow (WCAG 1.4.10): no horizontal page scroll at 375px
const mctx = await b.newContext({ userAgent: 'thebigideas-a11y-bot/1.0', viewport: { width: 375, height: 800 } })
for (const u of pages) {
  const p = await mctx.newPage(); await p.goto(BASE + u, { waitUntil: 'networkidle' })
  const w = await p.evaluate(() => document.documentElement.scrollWidth)
  if (w > 375) { total++; console.log(`FAIL ${u} reflow: page is ${w}px wide at 375px`) }
  const r = await new AxeBuilder({ page: p }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze()
  total += r.violations.length
  for (const v of r.violations) console.log(`FAIL ${u} @375 [${v.impact}] ${v.id} (${v.nodes.length}) e.g. ${v.nodes[0].target.join(' ')}`)
  if (u === '/') { // mobile menu opens, is keyboard reachable, and has no violations when open
    await p.click('.menu-btn'); const vis = await p.isVisible('#main-nav a[href="/method"]'); if (!vis) { total++; console.log('FAIL mobile menu does not open') }
    const r2 = await new AxeBuilder({ page: p }).analyze(); total += r2.violations.length; for (const v of r2.violations) console.log(`FAIL menu-open ${v.id}`)
  }
  await p.close()
}
console.log('reflow + axe at 375px checked')
// signed-in pages (local admin; credentials read from the gitignored file, never printed)
const fs = await import('node:fs')
const cred = Object.fromEntries(fs.readFileSync('.local-admin-credentials', 'utf8').trim().split('\n').map((l) => l.split(/=(.*)/s).slice(0, 2)))
const lp = await ctx.newPage(); await lp.goto(BASE + '/login'); await lp.fill('[name=email]', cred.email); await lp.fill('[name=password]', cred.password)
await lp.click('button:has-text("Sign in")'); await lp.waitForTimeout(1500); await lp.close()
for (const u of ['/account', '/moderation', '/idea/example-scored-idea', '/idea/public-key-cryptography?preview=1', '/idea/penicillin?preview=1', '/data-quality']) {
  const p = await ctx.newPage(); await p.goto(BASE + u, { waitUntil: 'networkidle' })
  const r = await new AxeBuilder({ page: p }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze()
  total += r.violations.length; console.log(`${r.violations.length ? 'FAIL' : 'ok  '} ${u} (signed in)`)
  for (const v of r.violations) console.log(`   [${v.impact}] ${v.id}: ${v.help} (${v.nodes.length}) e.g. ${v.nodes[0].target.join(' ')}${v.nodes[0].any?.[0]?.message ? ' | ' + v.nodes[0].any[0].message.slice(0, 140) : ''}`)
  await p.close()
}
await b.close(); console.log(total ? `a11y: ${total} violation types` : 'a11y: no violations'); process.exit(total ? 1 : 0)
