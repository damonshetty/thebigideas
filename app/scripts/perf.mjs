// Lighthouse (mobile default) on key pages; UA contains "bot" + "lighthouse" so hits are not counted.
import lighthouse from 'lighthouse'
import * as chromeLauncher from 'chrome-launcher'
import { chromium } from 'playwright'
const BASE = 'http://localhost:3210'
const args = process.argv.slice(2).filter((a) => a !== '--staff')
const pages = args.length ? args : ['/', '/ranking', '/method', '/idea/example-scored-idea', '/search?q=example', '/signup', '/legal/privacy-policy']
const chrome = await chromeLauncher.launch({ chromePath: chromium.executablePath(), chromeFlags: ['--headless=new', '--no-sandbox'] })
let bad = 0
// --staff: measure as the local admin (needed for draft previews). Credentials come from the gitignored file and are never printed.
let extraHeaders
if (process.argv.includes('--staff')) {
  const fs = await import('node:fs')
  const cred = Object.fromEntries(fs.readFileSync('.local-admin-credentials', 'utf8').trim().split('\n').map((l) => l.split(/=(.*)/s).slice(0, 2)))
  const lr = await fetch(BASE + '/api/users/login', { method: 'POST', headers: { 'content-type': 'application/json', 'user-agent': 'thebigideas-perf-bot' }, body: JSON.stringify({ email: cred.email, password: cred.password }) })
  extraHeaders = { Cookie: `payload-token=${(await lr.json()).token}` }
}
for (const u of pages) {
  const r = await lighthouse(BASE + u, { port: chrome.port, output: 'json', logLevel: 'error', onlyCategories: ['performance', 'accessibility', 'best-practices'],
    emulatedUserAgent: 'Mozilla/5.0 thebigideas-perf-bot Chrome-Lighthouse', extraHeaders })
  const c = r.lhr.categories, a = r.lhr.audits
  const sc = (k) => Math.round(c[k].score * 100)
  const line = `${u.padEnd(30)} perf ${sc('performance')} a11y ${sc('accessibility')} bp ${sc('best-practices')} | LCP ${a['largest-contentful-paint'].displayValue} TBT ${a['total-blocking-time'].displayValue} CLS ${a['cumulative-layout-shift'].displayValue}`
  if (a['http-status-code'] && a['http-status-code'].score !== 1) { bad++; console.log(`    - ${u}: page did not return 200 (signed out? use --staff for previews)`) }
  console.log(line)
  if (sc('performance') < 90 || sc('accessibility') < 100 || sc('best-practices') < 100) { bad++
    for (const [id, x] of Object.entries(a)) if (x.score !== null && x.score < 0.9 && x.scoreDisplayMode !== 'informative' && x.scoreDisplayMode !== 'manual' && x.scoreDisplayMode !== 'notApplicable') console.log(`    - ${id}: ${x.title}${x.displayValue ? ' (' + x.displayValue + ')' : ''}`) }
}
await chrome.kill(); process.exit(0)
