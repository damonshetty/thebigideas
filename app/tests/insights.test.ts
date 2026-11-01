import { test } from 'node:test'
import assert from 'node:assert/strict'
import { uncertaintyText, confidence, scoreChanges, publicCredits, citations, badgeHtml, priorArtLinks, originYear, timeline } from '../src/lib/insights'
const full = { total: 51, low: 51, high: 51, missing: [], coverage: 1 }
const part = { total: null, low: 20, high: 70, missing: ['depth', 'reach'], coverage: 0.5 }
test('uncertainty wording never says Range X–X', () => {
  assert.match(uncertaintyText(full), /^Uncertainty: low/)
  assert.match(uncertaintyText(part), /from 20 to 70, because 2 criteria have/)
})
test('confidence levels', () => {
  assert.equal(confidence(full, 3).level, 'high')
  assert.equal(confidence(full, 1).level, 'medium')
  assert.equal(confidence(part, 5).level, 'low')
  assert.equal(confidence(full, 0).pct, 100)
})
test('score changelog explains why it moved', () => {
  const c = scoreChanges([
    { computedAt: '2026-01-01', version: '0.1', subs: [{ key: 'reach', value: 50 }], calc: { ...part, low: 10 } },
    { computedAt: '2026-02-01', version: '0.2', subs: [{ key: 'reach', value: 60 }, { key: 'depth', value: 40 }], calc: { ...part, low: 30 } },
  ])
  assert.equal(c.length, 2); assert.equal(c[0].delta, 20); assert.equal(c[1].why[0], 'First score')
  assert.deepEqual(c[0].why, ['Method changed v0.1 → v0.2', 'reach: 50 → 60', 'depth: new data (40)'])
})
test('credits: only sourced are public; shared when 2+', () => {
  const r = publicCredits([{ name: 'A', sourceUrl: 'https://a.org' }, { name: 'B', sourceUrl: 'https://b.org' }, { name: 'C', sourceUrl: '' }, { name: 'D', sourceUrl: 'javascript:x' }])
  assert.equal(r.list.length, 2); assert.equal(r.hidden, 2); assert.equal(r.kind, 'shared')
  assert.equal(publicCredits([{ name: 'A', sourceUrl: 'https://a.org' }]).kind, 'single')
  assert.equal(publicCredits([{ name: 'A', sourceUrl: 'https://a.org' }], 'disputed').kind, 'disputed')
  assert.equal(publicCredits(null).kind, 'none')
})
test('citations and badge are escaped and link-only', () => {
  const c = citations({ title: 'T {x}', url: 'http://l/idea/foo', accessed: new Date('2026-11-01T12:00:00Z'), version: '0.1' })
  assert.match(c.apa, /Retrieved 1 November 2026, from http:\/\/l\/idea\/foo/)
  assert.match(c.bibtex, /@misc\{tbi-foo-2026,/); assert.ok(!c.bibtex.includes('{x}'))
  const b = badgeHtml({ title: '<b>"x"', url: 'http://l/i', score: 51, version: '0.1', asOf: new Date('2026-11-01'), isExample: true })
  assert.ok(!b.includes('<b>')); assert.ok(!/<img|<script/.test(b)); assert.match(b, /^<a href="http:\/\/l\/i".*EXAMPLE, not real/)
})
test('prior-art links encode the title', () => {
  const l = priorArtLinks('a&b c'); assert.equal(l.length, 3); assert.match(l[0].url, /q=a%26b%20c$/)
  assert.deepEqual(priorArtLinks('  '), [])
})
test('origin year parsing and timeline order', () => {
  assert.equal(originYear('1928-09-28'), 1928); assert.equal(originYear('c. 3500 BCE'), -3500); assert.equal(originYear('unknown'), null)
  const t = timeline([{ originDate: '1950' }, { originDate: '300 BC', originDatePrecision: 'century' }, { originDate: null }])
  assert.deepEqual(t.map((x) => x.label), ['c. 300 BCE', '1950'])
})
