// After hydration, every 404 (and staff pages for non-staff) must have the generic title and exactly one robots tag (noindex).
import { chromium } from 'playwright'
const BASE = 'http://localhost:3210', pages = ['/no-such-page', '/a/b/c', '/idea/nope', '/who-invented/nope', '/method/v/9.9', '/data-quality', '/moderation']
const b = await chromium.launch(); const p = await b.newPage(); let bad = 0
for (const u of pages) { await p.goto(BASE + u, { waitUntil: 'networkidle' }); await p.waitForTimeout(500)
  const t = await p.title(), r = await p.$$eval('meta[name=robots]', (m) => m.map((x) => x.content))
  const ok = t === 'Page not found | The Big Ideas' && r.length === 1 && /noindex/.test(r[0]); if (!ok) bad++
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${u} | ${t} | ${r.join(' || ')}`) }
await b.close(); console.log(bad ? `notfound-meta: ${bad} failing` : 'notfound-meta: all ok'); process.exit(bad ? 1 : 0)
