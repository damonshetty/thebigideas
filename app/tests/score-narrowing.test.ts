import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { JSDOM } from 'jsdom'
import axe from 'axe-core'
import { loadRecords, readIdeaRecord, type IdeaRecord } from '../src/lib/ideaRecords'
import { computeBandRange } from '../src/lib/ideaRecords'
import {
  NARROW_TITLE, buildScoreNarrowing, criteriaOf, gapSentence, narrowingText, rangeWidenings,
  type MethodCriterion, type ScoreNarrowing,
} from '../src/lib/scoreNarrowing'
import { ScoreNarrowingPanel } from '../src/app/(frontend)/idea/[slug]/ScoreNarrowing'

const here = path.dirname(fileURLToPath(import.meta.url))
const DIR = path.resolve(here, '../../research/ideas')
const FORBIDDEN = /confirmed|final/i

/** Published method v0.1, the same evidence text as the seeded method. */
const V01: MethodCriterion[] = [
  { key: 'reach', label: 'Reach', weight: 25, evidence: 'Official statistics bodies, company filings, UN/WHO/ITU data' },
  { key: 'depth', label: 'Depth of impact', weight: 25, evidence: 'Peer-reviewed studies, official health/economic data' },
  { key: 'longevity', label: 'Longevity', weight: 15, evidence: 'Dated primary records' },
  { key: 'enabling', label: 'Enabling power', weight: 15, evidence: 'Patent offices, citation databases with a suitable licence' },
  { key: 'recognition', label: 'Recognition', weight: 10, evidence: 'Prize bodies’ own laureate lists' },
  { key: 'originality', label: 'Originality', weight: 10, evidence: 'Earliest primary record (patent, paper, filing)' },
]

const recs = loadRecords(DIR)
const record = (slug: string) => recs.find((r) => r.slug === slug)!
const modelFor = (r: IdeaRecord, criteria: MethodCriterion[] = V01) => buildScoreNarrowing({
  methodVersion: r.scoring?.method_version ?? null,
  criteria,
  scoring: r.scoring ?? null,
})

function visible(html: string) {
  return html
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
}

function pageHtml(model: ScoreNarrowing) {
  return renderToStaticMarkup(React.createElement('article', null,
    React.createElement('h1', null, 'Penicillin'),
    React.createElement(ScoreNarrowingPanel, { model }),
  ))
}

test('empty bands widen the draft range by their published weight', () => {
  const parsed: Record<string, [number, number] | null> = {
    reach: null, depth: null, longevity: null, enabling: null, recognition: [81, 100], originality: [61, 80],
  }
  const { range, rows } = rangeWidenings(V01, parsed)
  assert.equal(range.low, 14.2)
  assert.equal(range.high, 98)
  assert.deepEqual(computeBandRange(parsed).low, 14.2)
  const by = Object.fromEntries(rows.map((r) => [r.key, r]))
  for (const key of ['reach', 'depth', 'longevity', 'enabling']) {
    assert.equal(by[key].empty, true)
    assert.equal(by[key].widensBy, V01.find((c) => c.key === key)!.weight)
  }
  assert.equal(by.recognition.empty, false)
  assert.equal(by.recognition.widensBy, 1.9)
  assert.equal(by.originality.widensBy, 1.9)
  const width = Math.round(rows.reduce((s, r) => s + r.widensBy, 0) * 10) / 10
  assert.equal(width, Math.round((range.high - range.low) * 10) / 10)
})

test('the points follow the weights passed in, not a fixed table', () => {
  const heavy = V01.map((c) => c.key === 'reach' ? { ...c, weight: 40 } : c.key === 'depth' ? { ...c, weight: 10 } : c)
  const model = modelFor(record('penicillin'), heavy)
  const reach = model.gaps.find((c) => c.key === 'reach')!
  const depth = model.gaps.find((c) => c.key === 'depth')!
  assert.equal(reach.widensBy, 40)
  assert.equal(depth.widensBy, 10)
  assert.match(gapSentence(reach, model), /by 40 points/)
  assert.match(gapSentence(depth, model), /by 10 points/)
  assert.equal(model.low, 14.2)
  assert.equal(model.high, 98)
})

test('a band that cannot be read counts as no band yet and widens by the full weight', () => {
  const scoring = {
    method_version: '0.1',
    criteria: {
      reach: { band: 'soon', reason: 'not a band' },
      depth: { band: '0-20' },
      longevity: { band: '81-100' },
      enabling: { band: '41-60' },
      recognition: { band: '81-100' },
      originality: { band: '61-80' },
    },
  }
  const model = buildScoreNarrowing({ methodVersion: '0.1', criteria: V01, scoring })
  assert.equal(model.show, true)
  assert.deepEqual(model.gaps.map((c) => c.key), ['reach'])
  assert.equal(model.gaps[0].widensBy, 25)
  assert.equal(model.criteria.find((c) => c.key === 'reach')!.bandLabel, null)
  assert.match(narrowingText(model), /Reach \(25% weight\): no band yet/)
})

test('the section is hidden when every criterion has a band', () => {
  const scoring = {
    method_version: '0.1',
    criteria: Object.fromEntries(V01.map((c) => [c.key, { band: '41-60' }])),
  }
  const model = buildScoreNarrowing({ methodVersion: '0.1', criteria: V01, scoring })
  assert.equal(model.show, false)
  assert.equal(narrowingText(model), '')
  assert.equal(renderToStaticMarkup(React.createElement(ScoreNarrowingPanel, { model })), '')
  assert.equal(buildScoreNarrowing({ methodVersion: '0.1', criteria: V01, scoring: null }).show, false)
})

test('weights that do not total 100 are not used to invent a point figure', () => {
  const bad = V01.map((c) => c.key === 'reach' ? { ...c, weight: 10 } : c)
  const model = modelFor(record('penicillin'), bad)
  assert.equal(model.weightsOk, false)
  assert.equal(model.gaps[0].widensBy, null)
  const text = narrowingText(model)
  assert.match(text, /do not total 100/)
  assert.doesNotMatch(text, /widens the draft range by \d/)
})

test('wording stays a draft range, and a stored note is never copied', () => {
  const scoring = {
    method_version: '0.1',
    criteria: {
      reach: { band: null, reason: 'This band is confirmed and final. Damon to review.' },
      depth: { band: '41-60', reason: 'A final confirmed call. Damon can change.' },
      longevity: { band: '81-100' },
      enabling: { band: '41-60' },
      recognition: { band: '81-100' },
      originality: { band: '61-80' },
    },
  }
  const model = buildScoreNarrowing({ methodVersion: '0.1', criteria: V01, scoring })
  const text = narrowingText(model)
  assert.match(text, /draft range/)
  assert.match(text, /pending review/)
  assert.equal(model.pending.map((c) => c.key).sort().join(','), 'depth,reach')
  assert.doesNotMatch(text, FORBIDDEN)
  assert.doesNotMatch(text, /https?:\/\//)
  assert.doesNotMatch(text, /World Bank|Lancet|NASA/)
})

test('stored records: draft range, pending review, and no forbidden words', () => {
  const seed = fs.readFileSync(path.join(here, '../src/seed.ts'), 'utf8')
  for (const c of V01) assert.ok(seed.includes(c.evidence || ''), c.key)
  for (const r of recs) {
    const model = modelFor(r)
    if (!model.show) continue
    const text = narrowingText(model)
    assert.match(text, /draft range/, r.slug)
    assert.match(text, /method v0\.1/, r.slug)
    assert.doesNotMatch(text, FORBIDDEN, r.slug)
    assert.doesNotMatch(text, /https?:\/\//, r.slug)
    for (const gap of model.gaps) {
      assert.equal(gap.bandLabel, null, r.slug)
      assert.equal(gap.widensBy, V01.find((c) => c.key === gap.key)!.weight, `${r.slug} ${gap.key}`)
      if (gap.sourceKind) assert.ok(text.includes(gap.sourceKind), `${r.slug} ${gap.key}`)
    }
  }
  const pen = modelFor(record('penicillin'))
  assert.equal(pen.low, 14.2)
  assert.equal(pen.high, 98)
  assert.equal(pen.pending.length, 0)
  assert.deepEqual(pen.gaps.map((c) => c.key), ['reach', 'depth', 'longevity', 'enabling'])
  const depth = gapSentence(pen.gaps.find((c) => c.key === 'depth')!, pen)
  assert.match(depth, /Peer-reviewed studies, official health\/economic data/)
  assert.doesNotMatch(depth, /WHO|World Bank/)
  const reach = gapSentence(pen.gaps.find((c) => c.key === 'reach')!, pen)
  assert.match(reach, /Official statistics bodies, company filings, UN\/WHO\/ITU data/)
  assert.match(reach, /by 25 points/)

  const advantage = modelFor(record('comparative-advantage'))
  assert.equal(advantage.low, 18.3)
  assert.equal(advantage.high, 94)
  assert.deepEqual(advantage.pending.map((c) => c.key), ['enabling'])
  assert.ok(!advantage.gaps.some((c) => c.key === 'enabling'))
  assert.match(narrowingText(advantage), /Enabling power \(15% weight\): band 41–60\. Pending review\./)

  const haber = modelFor(record('haber-bosch-nitrogen-fixation'))
  const reachH = haber.criteria.find((c) => c.key === 'reach')!
  assert.equal(reachH.empty, true)
  assert.equal(reachH.pendingReview, true)
  assert.equal(reachH.widensBy, 25)

  const insulin = modelFor(record('insulin'))
  assert.equal(insulin.criteria.find((c) => c.key === 'depth')!.pendingReview, true)
  assert.equal(insulin.criteria.find((c) => c.key === 'reach')!.pendingReview, false)
  assert.ok(insulin.gaps.some((c) => c.key === 'reach'))
  assert.ok(!insulin.gaps.some((c) => c.key === 'depth'))
})

test('idea page renders the section, and hides it when nothing is empty', async () => {
  const model = modelFor(record('penicillin'))
  const html = pageHtml(model)
  assert.match(html, /<h1>Penicillin<\/h1>/)
  assert.match(html, /<h2 id="score-narrowing">Why this rank \/ What would narrow this score<\/h2>/)
  assert.match(html, /<h3>Bands in this draft range<\/h3>/)
  assert.match(html, /<h3>Calls awaiting review<\/h3>/)
  assert.match(html, /<h3>What would narrow this draft range<\/h3>/)
  assert.match(html, /<a href="\/method\/v\/0\.1">method v0\.1<\/a>/)
  assert.match(html, /<ul>/)
  assert.equal((html.match(/<ul>/g) || []).length, 2)
  assert.doesNotMatch(html, FORBIDDEN)
  const stripped = visible(html)
  for (const line of narrowingText(model).split('\n')) assert.ok(stripped.includes(line), line)
  const dom = new JSDOM(`<!doctype html><html lang="en-GB"><head><title>Penicillin</title></head><body><main>${html}</main></body></html>`, { pretendToBeVisual: true, url: 'http://localhost/idea/penicillin' })
  const results = await axe.run(dom.window.document.body, {
    runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] },
  })
  assert.deepEqual(results.violations.map((v) => `${v.id}: ${v.help}`), [])

  const hidden = pageHtml(buildScoreNarrowing({
    methodVersion: '0.1',
    criteria: V01,
    scoring: { method_version: '0.1', criteria: Object.fromEntries(V01.map((c) => [c.key, { band: '21-40' }])) },
  }))
  assert.doesNotMatch(hidden, /score-narrowing/)
  assert.match(hidden, /<h1>Penicillin<\/h1>/)
})

test('readIdeaRecord loads one slug and refuses a path', () => {
  assert.equal(readIdeaRecord(DIR, 'penicillin')?.title, 'Penicillin')
  assert.equal(readIdeaRecord(DIR, '../seed'), null)
  assert.equal(readIdeaRecord(DIR, 'no-such-idea'), null)
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'narrow-'))
  fs.writeFileSync(path.join(tmp, 'broken.json'), '{')
  assert.equal(readIdeaRecord(tmp, 'broken'), null)
  fs.rmSync(tmp, { recursive: true })
})

test('noindex is unchanged and the idea page wires the section in', () => {
  const layout = fs.readFileSync(path.join(here, '../src/app/(frontend)/layout.tsx'), 'utf8')
  assert.match(layout, /index: false/)
  assert.match(layout, /follow: false/)
  const next = fs.readFileSync(path.join(here, '../next.config.ts'), 'utf8')
  assert.match(next, /noindex, nofollow, noarchive/)
  const page = fs.readFileSync(path.join(here, '../src/app/(frontend)/idea/[slug]/page.tsx'), 'utf8')
  assert.match(page, /ScoreNarrowingPanel/)
  assert.match(page, /narrowing\.show/)
  assert.doesNotMatch(page, /index:\s*true/)
  assert.equal(criteriaOf({ criteria: [{ key: 'reach', label: 'Reach', weight: 25, evidence: ' Official statistics bodies ' }] })[0].evidence, 'Official statistics bodies')
})
