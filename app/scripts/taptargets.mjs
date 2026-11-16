// Tap-target check at 375px: every visible link, button and form control must be at least 44px tall (Carp rule).
import { chromium } from 'playwright'
const BASE = process.env.BASE || 'http://localhost:3210'
const pages = ['/', '/ranking', '/method', '/method/v/0.1', '/score-vs-crowd', '/teachers', '/who-invented/example-scored-idea', '/about', '/search?q=example', '/submit', '/suggest/1', '/new-ideas', '/peoples-rank', '/login', '/signup', '/category/medicine-and-health', '/idea/example-scored-idea', '/legal/privacy-policy'].concat(process.env.TBI_WEIGHT_EXPLORER ? ['/method/explore'] : [])
const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 375, height: 800 }, userAgent: 'TBI-taptargets-bot' }); const pg = await ctx.newPage()
let bad = 0
for (const u of pages) { await pg.goto(BASE + u, { waitUntil: 'networkidle' })
  const small = await pg.$$eval('a[href], button, input:not([type=hidden]), select, summary, textarea', (els) => els.filter((e) => { const r = e.getBoundingClientRect(), s = getComputedStyle(e)
    return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && !e.closest('.skip') && !e.classList.contains('skip') && r.height < 43.5 }).map((e) => `${e.tagName.toLowerCase()} "${(e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 30)}" ${Math.round(e.getBoundingClientRect().height)}px`))
  if (small.length) { bad += small.length; console.log(`FAIL ${u}: ${small.length}\n  ${small.slice(0, 8).join('\n  ')}`) } else console.log(`ok   ${u}`) }
await b.close(); if (bad) { console.log(`taptargets: ${bad} under 44px`); process.exit(1) } else console.log('taptargets: all >= 44px at 375px')
