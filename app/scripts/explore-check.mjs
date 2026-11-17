// End-to-end check of /method/explore (the weight explorer). Read-only: it only moves sliders in a browser; nothing is written.
// Needs the server running with TBI_WEIGHT_EXPLORER=on (or =draft for local draft data). --expect-empty checks the portfolio-mode empty state.
import { chromium } from 'playwright'
const B = process.env.BASE || 'http://127.0.0.1:3210'
if (!/^http:\/\/(127\.0\.0\.1|localhost):(3210|8090)$/.test(B)) { console.error('explore-check: local :3210 or the :8090 demo only'); process.exit(2) }
const emptyMode = process.argv.includes('--expect-empty')
const fail = (m) => { console.error('explore-check FAIL:', m); process.exitCode = 1 }
const br = await chromium.launch(); const ctx = await br.newContext({ userAgent: 'tbi-explore-check-bot', reducedMotion: 'reduce' }); const pg = await ctx.newPage()
const csp = []; pg.on('console', (m) => { if (/Content Security Policy/i.test(m.text())) csp.push(m.text().slice(0, 160)) })
const r = await pg.goto(`${B}/method/explore`, { waitUntil: 'networkidle' })
if (r.status() !== 200) { fail(`status ${r.status()} (is TBI_WEIGHT_EXPLORER on?)`); await br.close(); process.exit() }
const order = () => pg.locator('.explore-list > li strong').allTextContents()
const status = () => pg.getByRole('status').filter({ hasText: /weights|version/ }).first().textContent()
const sliders = await pg.locator('input[type=range]').count()
if (sliders < 2) fail(`only ${sliders} sliders`)
for (const s of await pg.locator('input[type=range]').all()) { const id = await s.getAttribute('id'); if (!(await pg.locator(`label[for="${id}"]`).count())) fail(`slider ${id} has no label`) }
if (emptyMode) {
  if (!(await pg.getByText('No ideas have confirmed facts yet').count())) fail('no polite empty state')
  if (await pg.getByText('DRAFT test data').count()) fail('draft data shown in portfolio mode')
} else {
  const start = await order(); if (start.length < 2) fail(`need 2+ ideas, got ${start.length}`)
  if (!/Official weights/.test(await status())) fail('initial status')
  // Keyboard only: Reach to 100, everything else to 0.
  await pg.locator('#w-reach').focus(); await pg.keyboard.press('End')
  for (const k of ['depth', 'longevity', 'enabling', 'recognition', 'originality']) { await pg.locator(`#w-${k}`).focus(); await pg.keyboard.press('Home') }
  await pg.waitForTimeout(900)
  const mine = await order()
  if (JSON.stringify(mine) === JSON.stringify(start)) fail('order did not change')
  if (!/Your version, not the official ranking/.test(await status())) fail('status did not announce "your version"')
  if (!(await pg.getByText('This is your version, not the official ranking.').count())) fail('visible notice missing')
  const reasons = await pg.locator('.explore-list p.small').allTextContents()
  if (!reasons.some((t) => /^(Up|Down) \d+ places? because /.test(t))) fail('no plain-English reasons')
  const url = pg.url(); if (!/[?&]w=reach:100,depth:0/.test(url)) fail(`URL does not hold the weights: ${url}`)
  const share = await pg.locator('#ex-share').inputValue(); if (share !== url) fail(`share box ${share} != ${url}`)
  await pg.goto(url, { waitUntil: 'networkidle' }); if (JSON.stringify(await order()) !== JSON.stringify(mine)) fail('shared URL gives a different order')
  await pg.getByRole('button', { name: 'Reset to the official weights' }).click(); await pg.waitForTimeout(900)
  if (JSON.stringify(await order()) !== JSON.stringify(start)) fail('reset did not restore the official order')
  if (!pg.url().endsWith('/method/explore')) fail(`reset left the URL as ${pg.url()}`)
  console.log(`explore-check: ${sliders} sliders, ${start.length} ideas, ${mine.filter((t, i) => t !== start[i]).length} positions changed, ${reasons.filter(Boolean).length} reasons`)
}
if (csp.length) fail(`CSP reports: ${csp.join(' | ')}`)
await br.close()
if (!process.exitCode) console.log(`explore-check: all checks passed${emptyMode ? ' (empty state)' : ''}`)
