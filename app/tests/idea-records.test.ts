import { test } from 'node:test'
import assert from 'node:assert/strict'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import fs from 'node:fs'
import {
  compareRecord, computeBandRange, currentSummary, factImportKey, importableFacts, indexRows,
  loadRecords, mapSourceToFact, orphanDbFacts, parseBand, recordBandRange, validateRecord,
} from '../src/lib/ideaRecords'

const DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../research/ideas')
const recs = loadRecords(DIR)
const pen = recs.find((r) => r.slug === 'penicillin')!

test('launch records load and validate', () => {
  assert.equal(recs.length, 32)
  assert.equal(new Set(recs.map((r) => r.slug)).size, 32)
  for (const r of recs) {
    const err = validateRecord(r)
    assert.deepEqual(err, [], r.slug)
  }
  assert.equal(recs.filter((r) => r.research_status === 'sourced').length, 4)
})

test('index lists every record', () => {
  const rows = indexRows(recs)
  assert.equal(rows.length, 32)
  const csv = fs.readFileSync(path.join(DIR, 'index.csv'), 'utf8')
  for (const r of recs) assert.match(csv, new RegExp(`^${r.slug},`, 'm'))
})

test('sourced ideas have a specific current summary and opened official or primary sources', () => {
  for (const r of recs.filter((x) => x.research_status === 'sourced')) {
    const sum = currentSummary(r)
    assert.ok(sum.length > 200, r.slug)
    assert.ok(importableFacts(r).some((s) => s.type === 'official' || s.type === 'primary'), r.slug)
    assert.ok((r.sources || []).every((s) => !s.confirmed_by && !s.confirmed_at), r.slug)
  }
})

test('facts map to unconfirmed rows and never import an unopened page', () => {
  const s = importableFacts(pen)[0]
  const m: any = mapSourceToFact(pen.slug, s)
  assert.equal(m.data.status, 'unconfirmed')
  assert.equal(m.data.sourceUrl, s.url)
  assert.equal(m.data.importKey, factImportKey(pen.slug, s))
  assert.equal((mapSourceToFact(pen.slug, { ...s, fetch_ok: false }) as any).skip, 'source not fetched this pass')
  assert.equal((mapSourceToFact(pen.slug, { ...s, url: 'ftp://x' }) as any).skip, 'missing source, date or claim')
  assert.equal((mapSourceToFact(pen.slug, { ...s, supports: 'vibes' }) as any).skip, 'unknown criterion')
})

test('band ranges follow method v0.1, including NaN and inverted bands', () => {
  const penRange = recordBandRange(pen)
  assert.equal(penRange.low, 14.2)
  assert.equal(penRange.high, 98)
  assert.ok(penRange.missing.includes('reach'))
  const full = computeBandRange({
    reach: [81, 100], depth: [81, 100], longevity: [81, 100],
    enabling: [81, 100], recognition: [81, 100], originality: [81, 100],
  })
  assert.equal(full.low, 81)
  assert.equal(full.high, 100)
  assert.equal(full.missing.length, 0)
  assert.throws(() => computeBandRange({ reach: [Number.NaN, 10] as any }))
  assert.throws(() => computeBandRange({ reach: [-1, 10] }))
  assert.throws(() => computeBandRange({ reach: [80, 20] }))
  assert.deepEqual(parseBand('61-80'), [61, 80])
  assert.equal(parseBand('nope'), null)
})

test('compare reports missing ideas and field drift, and stays quiet when they match', () => {
  const s = importableFacts(pen)[0]
  const mapped: any = mapSourceToFact(pen.slug, s)
  const ok = compareRecord(pen, {
    title: pen.title, type: pen.type, status: 'draft', summary: currentSummary(pen),
    category_slugs: [pen.category_slug],
    facts: importableFacts(pen).map((src) => {
      const m: any = mapSourceToFact(pen.slug, src)
      return { importKey: m.data.importKey, sourceUrl: src.url, field: src.what_it_supports, status: 'unconfirmed', checkedOn: src.checked_on }
    }),
  })
  assert.deepEqual(ok, [])
  const missing = compareRecord(pen, { missing: true })
  assert.equal(missing[0].field, 'idea')
  const drift = compareRecord(pen, { title: 'Other', type: pen.type, status: 'published', summary: currentSummary(pen), category_slugs: [pen.category_slug], facts: [] })
  assert.ok(drift.some((d) => d.field === 'title'))
  assert.ok(drift.some((d) => d.field === 'status'))
  assert.ok(drift.some((d) => d.field.startsWith('fact:')))
  void mapped
})

test('WWW Internet-users figure is context only and does not fill reach', () => {
  const web = recs.find((r) => r.slug === 'world-wide-web')!
  assert.equal(web.scoring?.criteria?.reach?.band ?? null, null)
  const range = recordBandRange(web)
  assert.equal(range.low, 12.3)
  assert.equal(range.high, 92)
  assert.ok(range.missing.includes('reach'))
  const ctx = (web.sources || []).find((s) => (s.url || '').includes('IT.NET.USER.ZS'))
  assert.equal(ctx?.context_only, true)
  assert.ok(!ctx?.supports)
  const mapped: any = mapSourceToFact(web.slug, ctx!)
  assert.equal(mapped.data.supports, null)
  assert.match(mapped.data.sourceNote, /context_only=true/)
})

test('publisher papers that could not be opened are flagged metadata_only', () => {
  const paper = (pen.sources || []).find((s) => (s.url || '').includes('doi.org/10.1016'))
  assert.equal(paper?.metadata_only, true)
  const mapped: any = mapSourceToFact(pen.slug, paper!)
  assert.match(mapped.data.sourceNote, /metadata_only=true/)
  assert.match(mapped.data.verifiedBy, /metadata only/i)
})

test('compare reports orphan DB facts that are not in the record', () => {
  const facts = importableFacts(pen).map((src) => {
    const m: any = mapSourceToFact(pen.slug, src)
    return { importKey: m.data.importKey, sourceUrl: src.url, field: src.what_it_supports, status: 'unconfirmed', checkedOn: src.checked_on }
  })
  const extra = { importKey: 'old-csv', sourceUrl: 'https://www.who.int/news-room/fact-sheets/detail/immunization-coverage', field: 'DTP3 leftover', status: 'unconfirmed' }
  assert.equal(orphanDbFacts(pen, [...facts, extra]).length, 1)
  const diffs = compareRecord(pen, {
    title: pen.title, type: pen.type, status: 'draft', summary: currentSummary(pen),
    category_slugs: [pen.category_slug], facts: [...facts, extra],
  })
  assert.ok(diffs.some((d) => d.field.startsWith('orphanFact:')))
})

test('backup script also packs research/', () => {
  const sh = fs.readFileSync(path.resolve(DIR, '../../scripts/backup.sh'), 'utf8')
  assert.match(sh, /thebigideas-research-.*\.tar\.gz/)
  assert.match(sh, /tar -czf .* research/)
})
