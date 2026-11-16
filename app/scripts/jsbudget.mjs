// JS budget: compressed bytes of JavaScript loaded on first view, per page. Budget 150 KB. Bot UA so nothing is counted.
import { chromium } from '@playwright/test'
const BASE = 'http://localhost:3210', BUDGET = 150 * 1024
const pages = ['/', '/ranking', '/method', '/idea/example-scored-idea', '/category/medicine-and-health', '/submit', '/suggest/1', '/search?q=example', '/legal/childrens-code-assessment'].concat(process.env.TBI_WEIGHT_EXPLORER ? ['/method/explore'] : [])
const b = await chromium.launch()
let fail = 0
for (const u of pages) {
  const ctx = await b.newContext({ userAgent: 'thebigideas-jsbudget-bot/1.0' }) // fresh cache per page
  const p = await ctx.newPage(); let bytes = 0
  const cdp = await ctx.newCDPSession(p); await cdp.send('Network.enable')
  const js = new Set()
  cdp.on('Network.responseReceived', (e) => { if (e.type === 'Script') js.add(e.requestId) })
  cdp.on('Network.loadingFinished', (e) => { if (js.has(e.requestId)) bytes += e.encodedDataLength })
  await p.goto(BASE + u, { waitUntil: 'networkidle' }); await p.waitForTimeout(300)
  const ok = bytes <= BUDGET; if (!ok) fail++
  console.log(`${ok ? 'ok  ' : 'OVER'} ${(bytes / 1024).toFixed(1).padStart(6)} KB  ${u}`)
  await ctx.close()
}
await b.close(); console.log(fail ? `jsbudget: ${fail} page(s) over 150 KB` : 'jsbudget: all pages within 150 KB'); process.exit(fail ? 1 : 0)
