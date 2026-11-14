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
  assert.equal(recs.filter((r) => r.research_status === 'sourced').length, 32)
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
  assert.match(mapped.data.sourceNote, /only bibliographic metadata was read, from: Crossref/)
})

test('metadata_only notes name the surface actually opened, not always Crossref', () => {
  const ins = recs.find((r) => r.slug === 'insulin')!
  const pmc: any = mapSourceToFact(ins.slug, (ins.sources || []).find((s) => s.metadata_only)!)
  assert.match(pmc.data.sourceNote, /from: PubMed Central/)
  assert.doesNotMatch(pmc.data.sourceNote, /Crossref/)
  for (const r of recs) for (const s of r.sources || []) if (s.metadata_only) assert.ok((s.metadata_surface || '').trim(), `${r.slug} ${s.url}`)
  assert.ok(validateRecord({ ...ins, sources: [{ ...(ins.sources || [])[1], metadata_surface: '' }] }).some((e) => /metadata_surface/.test(e)))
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

test('batch 2: ranges match method v0.1, scoring evidence is official or primary, context figures fill no band', () => {
  const expected: Record<string, [number, number]> = {
    insulin: [46.6, 98], 'mrna-vaccines': [24.5, 88], 'internet-protocol-tcp': [12.3, 92], 'public-key-cryptography': [30.5, 90],
  }
  for (const [slug, [lo, hi]] of Object.entries(expected)) {
    const r = recs.find((x) => x.slug === slug)!
    assert.equal(r.research_status, 'sourced', slug)
    const range = recordBandRange(r)
    assert.equal(range.low, lo, slug)
    assert.equal(range.high, hi, slug)
    assert.equal(r.scoring?.range?.low, lo, slug)
    assert.equal(r.scoring?.range?.high, hi, slug)
    for (const [crit, c] of Object.entries<any>(r.scoring?.criteria || {})) {
      if (!c.band) continue
      assert.ok(c.evidence_urls.length, `${slug} ${crit} needs evidence`)
      for (const u of c.evidence_urls) {
        const s = (r.sources || []).find((x) => x.url === u && !x.context_only)
        assert.ok(s && (s.type === 'official' || s.type === 'primary') && s.fetch_ok, `${slug} ${crit}: ${u}`)
      }
    }
    for (const s of r.sources || []) {
      assert.equal(s.confirmed_by, '', slug)
      assert.equal(s.confirmed_at, '', slug)
      if ((s.url || '').includes('doi.org/')) assert.equal(s.metadata_only, true, `${slug} ${s.url}`)
    }
  }
  const mrna = recs.find((x) => x.slug === 'mrna-vaccines')!
  assert.equal(mrna.scoring?.criteria?.reach?.band ?? null, null)
  assert.ok((mrna.sources || []).some((s) => /13 billion/.test(s.quote_or_value || '') && s.context_only && !s.supports))
  const ip = recs.find((x) => x.slug === 'internet-protocol-tcp')!
  assert.equal(ip.scoring?.criteria?.reach?.band ?? null, null)
})

test('IEEE transistor milestone was re-opened but still does not count', () => {
  const t = recs.find((x) => x.slug === 'transistor')!
  const ieee = (t.sources || []).find((s) => (s.url || '').includes('ethw.org'))!
  assert.equal(ieee.fetch_ok, true)
  assert.equal(ieee.type, 'secondary')
  assert.ok(ieee.archive_url && ieee.archive_captured_on)
  for (const c of Object.values<any>(t.scoring?.criteria || {})) assert.ok(!(c.evidence_urls || []).includes(ieee.url))
})

test('batch 3: ranges, official or primary evidence, context-only figures and unconfirmed facts', () => {
  const expected: Record<string, [number, number]> = {
    'powered-aeroplane-flight': [33.5, 93], 'lithium-ion-battery': [39.8, 79], 'nuclear-fission': [32.5, 92], 'solar-photovoltaic-electricity': [29.7, 77],
  }
  for (const [slug, [lo, hi]] of Object.entries(expected)) {
    const r = recs.find((x) => x.slug === slug)!
    assert.equal(r.research_status, 'sourced', slug)
    assert.deepEqual([recordBandRange(r).low, recordBandRange(r).high], [lo, hi], slug)
    assert.deepEqual([r.scoring?.range?.low, r.scoring?.range?.high], [lo, hi], slug)
    assert.deepEqual(validateRecord(r), [], slug)
    for (const [crit, c] of Object.entries<any>(r.scoring?.criteria || {})) {
      if (!c.band) continue
      for (const u of c.evidence_urls) {
        const s = (r.sources || []).find((x) => x.url === u && !x.context_only)
        assert.ok(s && (s.type === 'official' || s.type === 'primary') && s.fetch_ok, `${slug} ${crit}: ${u}`)
      }
    }
    assert.ok((r.sources || []).some((s) => s.supports === 'downside'), `${slug} has a sourced downside`)
    for (const s of r.sources || []) assert.equal(s.confirmed_by, '', slug)
  }
  const flight = recs.find((x) => x.slug === 'powered-aeroplane-flight')!
  assert.equal(flight.scoring?.criteria?.reach?.band ?? null, null)
  assert.ok((flight.sources || []).some((s) => (s.url || '').includes('IS.AIR.PSGR') && s.context_only && !s.supports))
  const fission = recs.find((x) => x.slug === 'nuclear-fission')!
  assert.equal(fission.scoring?.criteria?.reach?.band ?? null, null)
})

test('band decisions made at Damon\'s request are recorded in reasons and edit history', () => {
  const tag = /Band chosen by The Big Ideas bot at Damon's request, 10 Nov 2026; Damon can change/
  const checks: [string, string, string][] = [['insulin', 'depth', '81-100'], ['mrna-vaccines', 'depth', '41-60'], ['public-key-cryptography', 'enabling', '61-80']]
  for (const [slug, crit, band] of checks) {
    const r: any = recs.find((x) => x.slug === slug)!
    assert.equal(r.scoring.criteria[crit].band, band, slug)
    assert.match(r.scoring.criteria[crit].reason, tag)
    assert.ok(r.scoring.edit_history.some((h: any) => h.criterion === crit && h.band_to === band && tag.test(h.edited_why)), slug)
  }
  const t = recs.find((x) => x.slug === 'transistor')!
  assert.equal(t.next_review_due, '2027-02-10')
})

test('review of 2c232dc: flight has an independent official source, unread contract terms are not stated, wiki and metadata-only facts are flagged', () => {
  const flight = recs.find((x) => x.slug === 'powered-aeroplane-flight')!
  const nps = (flight.sources || []).filter((s) => (s.url || '').includes('nps.gov'))
  for (const crit of ['longevity', 'enabling']) {
    assert.ok(nps.some((s) => s.supports === crit && s.type === 'official' && s.fetch_ok && s.archive_url), crit)
    const ev = (flight.scoring?.criteria as any)[crit].evidence_urls as string[]
    assert.ok(ev.some((u) => u.includes('nps.gov')) && ev.some((u) => u.includes('airandspace.si.edu')), crit)
  }
  const sum = currentSummary(flight)
  assert.doesNotMatch(sum, /bars|1948|neutrality/)
  assert.doesNotMatch(flight.open_questions?.[0] || '', /bars|1948/)
  assert.ok((flight.sources || []).filter((s) => (s.url || '').includes('loc.gov')).every((s) => s.type === 'lead' && s.fetch_ok === false))
  const ec = (flight.sources || []).find((s) => (s.url || '').includes('climate.ec.europa.eu'))!
  assert.match(ec.source_note || '', /datePublished 20 May 2026, dateModified 16 Sep 2026/)
  const pv = recs.find((x) => x.slug === 'solar-photovoltaic-electricity')!
  const ethw = (pv.sources || []).find((s) => (s.url || '').includes('ethw.org'))!
  assert.equal(ethw.type, 'lead')
  assert.equal(pv.scoring?.criteria?.recognition?.band ?? null, null)
  assert.ok(!(pv.open_questions || []).some((q) => /no official prize or IEEE Milestone/.test(q)))
  assert.doesNotMatch(currentSummary(recs.find((x) => x.slug === 'mrna-vaccines')!), /laboratory-made/)
  for (const r of recs) for (const s of r.sources || []) if (s.metadata_only) assert.match(s.source_note || '', /Needs a full read of the paper before this fact can be confirmed/, `${r.slug} ${s.url}`)
  const ins: any = recs.find((x) => x.slug === 'insulin')!
  assert.equal(ins.scoring.criteria.depth.band, '81-100')
  assert.match(ins.scoring.criteria.depth.reason, /reviewer .* questioned .*Damon decides/)
})

test('batch 4: ranges, official or primary evidence, context-only figures, tagged band calls and unconfirmed facts', () => {
  const expected: Record<string, [number, number]> = {
    'dna-double-helix': [26.5, 86], 'evolution-by-natural-selection': [24.4, 92], 'general-relativity': [30.5, 90], 'germ-theory-tuberculosis-bacillus': [32.5, 92],
  }
  const tag = /Band judgement by The Big Ideas bot, 14 Nov 2026; Damon to review and can change/
  for (const [slug, [lo, hi]] of Object.entries(expected)) {
    const r: any = recs.find((x) => x.slug === slug)!
    assert.equal(r.research_status, 'sourced', slug)
    assert.deepEqual([recordBandRange(r).low, recordBandRange(r).high], [lo, hi], slug)
    assert.deepEqual([r.scoring.range.low, r.scoring.range.high], [lo, hi], slug)
    assert.deepEqual(validateRecord(r), [], slug)
    assert.ok(currentSummary(r).length > 400, slug)
    for (const [crit, c] of Object.entries<any>(r.scoring.criteria)) {
      if (!c.band) continue
      for (const u of c.evidence_urls) {
        const s = (r.sources || []).find((x: any) => x.url === u && !x.context_only)
        assert.ok(s && (s.type === 'official' || s.type === 'primary') && s.fetch_ok, `${slug} ${crit}: ${u}`)
      }
    }
    assert.ok(r.scoring.edit_history.length >= 1, slug)
    assert.doesNotMatch(JSON.stringify(r), /at Damon's request/, slug)
    const last: Record<string, any> = {}
    for (const h of r.scoring.edit_history) {
      if (h.band_from === null || h.band_from !== h.band_to) assert.match(h.edited_why, tag, `${slug} ${h.criterion}`)
      last[h.criterion] = h
    }
    for (const [crit, h] of Object.entries<any>(last)) {
      assert.equal(h.band_to, r.scoring.criteria[crit].band, `${slug} ${crit}`)
      assert.match(r.scoring.criteria[crit].reason, tag)
    }
    for (const s of r.sources || []) { assert.equal(s.confirmed_by, '', slug); assert.equal(s.confirmed_at, '', slug) }
    for (const s of r.sources || []) if (s.fetch_ok && !s.metadata_only && s.type !== 'lead') assert.ok(s.archive_url && s.archive_captured_on, `${slug} snapshot ${s.url}`)
    assert.equal(r.scoring.criteria.reach.band, null, slug)
    assert.equal(r.scoring.criteria.depth.band, null, slug)
  }
  const ev: any = recs.find((x) => x.slug === 'evolution-by-natural-selection')!
  assert.ok(ev.sources.some((s: any) => /478 editions/.test(s.quote_or_value) && s.context_only && !s.supports))
  assert.equal(ev.scoring.criteria.recognition.band, null)
  assert.ok(ev.scoring.criteria.longevity.evidence_urls.length >= 3)
  assert.ok(ev.sources.some((s: any) => s.supports === 'longevity' && /6 January 2025/.test(s.source_note)))
  assert.ok(ev.sources.some((s: any) => (s.url || '').includes('catalogues.royalsociety.org') && s.context_only))
  const gr: any = recs.find((x) => x.slug === 'general-relativity')!
  assert.equal(gr.scoring.criteria.originality.band, '61-80')
  assert.ok(gr.scoring.criteria.originality.evidence_urls.some((u: string) => u.includes('gdz.sub.uni-goettingen.de')))
  assert.ok(gr.sources.some((s: any) => /Hilbert/.test(s.what_it_supports) && s.type === 'primary' && s.fetch_ok && s.archive_url))
  assert.equal(gr.scoring.criteria.recognition.band, '61-80')
  assert.deepEqual(gr.scoring.criteria.recognition.evidence_urls.map((u: string) => new URL(u).host), ['catalogues.royalsociety.org'])
  assert.ok(gr.scoring.edit_history.some((h: any) => h.criterion === 'originality' && h.band_from === '81-100' && h.band_to === '61-80'))
  assert.ok(gr.sources.some((s: any) => /photoelectric/.test(s.quote_or_value) && s.context_only))
  const tb: any = recs.find((x) => x.slug === 'germ-theory-tuberculosis-bacillus')!
  assert.ok(tb.sources.some((s: any) => /86 million/.test(s.quote_or_value) && s.context_only && !s.supports))
  assert.equal(tb.scoring.criteria.depth.band, null)
  assert.ok(tb.sources.some((s: any) => /Berliner klinische Wochenschrift issue \(Nr\. 15\) has not been opened/.test(s.source_note)))
  const fl: any = recs.find((x) => x.slug === 'powered-aeroplane-flight')!
  assert.match(currentSummary(fl), /57 seconds/); assert.match(currentSummary(fl), /59 seconds/)
})

test('batch 5: concepts ranges, official or primary evidence, gaps left empty, tagged band calls and unconfirmed facts', () => {
  const expected: Record<string, [number, number]> = {
    'game-theory': [32.5, 92], 'double-entry-bookkeeping': [25.4, 93], 'comparative-advantage': [18.3, 94], 'randomized-controlled-trial': [25.5, 85],
  }
  const tag = /Band judgement by The Big Ideas bot, 14 Nov 2026; Damon to review and can change/
  for (const [slug, [lo, hi]] of Object.entries(expected)) {
    const r: any = recs.find((x) => x.slug === slug)!
    assert.equal(r.research_status, 'sourced', slug)
    assert.deepEqual([recordBandRange(r).low, recordBandRange(r).high], [lo, hi], slug)
    assert.deepEqual([r.scoring.range.low, r.scoring.range.high], [lo, hi], slug)
    assert.deepEqual(validateRecord(r), [], slug)
    assert.ok(currentSummary(r).length > 400, slug)
    for (const [crit, c] of Object.entries<any>(r.scoring.criteria)) {
      if (!c.band) continue
      assert.ok(c.evidence_urls.length >= 1, `${slug} ${crit}`)
      for (const u of c.evidence_urls) {
        const s = (r.sources || []).find((x: any) => x.url === u && !x.context_only && x.supports === crit)
        assert.ok(s && (s.type === 'official' || s.type === 'primary') && s.fetch_ok && !s.metadata_only, `${slug} ${crit}: ${u}`)
      }
    }
    assert.ok(r.scoring.edit_history.length >= 1, slug)
    for (const h of r.scoring.edit_history) {
      assert.equal(h.band_from, null, slug); assert.match(h.edited_why, tag, `${slug} ${h.criterion}`)
      assert.equal(h.band_to, r.scoring.criteria[h.criterion].band, `${slug} ${h.criterion}`)
      assert.match(r.scoring.criteria[h.criterion].reason, tag)
    }
    for (const s of r.sources || []) {
      assert.equal(s.confirmed_by, '', slug); assert.equal(s.confirmed_at, '', slug)
      if (s.metadata_only) assert.match(s.source_note, /Needs a full read of the paper before this fact can be confirmed/, slug)
      if (s.type === 'lead') assert.equal(s.supports, null, slug)
      if (s.fetch_ok && !s.metadata_only && s.type !== 'lead') assert.ok(s.archive_url && s.archive_captured_on, `${slug} snapshot ${s.url}`)
    }
    assert.equal(r.scoring.criteria.reach.band, null, slug)
    assert.equal(r.scoring.criteria.depth.band, null, slug)
  }
  const gt: any = recs.find((x) => x.slug === 'game-theory')!
  assert.equal(gt.scoring.criteria.recognition.band, '81-100')
  assert.equal(gt.scoring.criteria.originality.band, '61-80')
  assert.equal(gt.scoring.criteria.longevity.band, '61-80')
  assert.ok(gt.sources.some((s: any) => /Borel/.test(s.what_it_supports) && s.metadata_only && !s.supports))
  const de: any = recs.find((x) => x.slug === 'double-entry-bookkeeping')!
  assert.equal(de.scoring.criteria.originality.band, null)
  assert.equal(de.scoring.criteria.longevity.band, '81-100')
  const ca: any = recs.find((x) => x.slug === 'comparative-advantage')!
  assert.equal(ca.scoring.criteria.originality.band, null)
  assert.equal(ca.scoring.criteria.recognition.band, null)
  assert.ok(ca.sources.some((s: any) => s.supports === 'downside' && /redistribution/.test(s.quote_or_value)))
  assert.ok(ca.sources.some((s: any) => s.type === 'lead' && (s.url || '').includes('econlib.org') && !s.fetch_ok))
  const rct: any = recs.find((x) => x.slug === 'randomized-controlled-trial')!
  assert.ok(rct.sources.some((s: any) => s.type === 'primary' && /random sampling numbers/.test(s.quote_or_value) && /1931/.test(s.quote_or_value)))
  assert.equal(rct.scoring.criteria.enabling.band, '41-60')
})

test('batch 6: business ideas ranges, official or primary evidence, sourced downsides, tagged band calls and unconfirmed facts', () => {
  const expected: Record<string, [number, number]> = {
    'joint-stock-limited-liability-company': [24.4, 92], 'intermodal-shipping-container': [34.7, 82], 'microcredit': [31.9, 59], 'moving-assembly-line': [38.8, 78],
  }
  const tag = /Band judgement by The Big Ideas bot(, | under Damon’s standing instruction of )14 Nov 2026; Damon to review and can change/
  for (const [slug, [lo, hi]] of Object.entries(expected)) {
    const r: any = recs.find((x) => x.slug === slug)!
    assert.equal(r.research_status, 'sourced', slug)
    assert.deepEqual([recordBandRange(r).low, recordBandRange(r).high], [lo, hi], slug)
    assert.deepEqual([r.scoring.range.low, r.scoring.range.high], [lo, hi], slug)
    assert.deepEqual(validateRecord(r), [], slug)
    assert.ok(currentSummary(r).length > 400, slug)
    for (const [crit, c] of Object.entries<any>(r.scoring.criteria)) {
      if (!c.band) continue
      assert.ok(c.evidence_urls.length >= 1, `${slug} ${crit}`)
      for (const u of c.evidence_urls) {
        const s = (r.sources || []).find((x: any) => x.url === u && !x.context_only && x.supports === crit)
        assert.ok(s && (s.type === 'official' || s.type === 'primary') && s.fetch_ok && !s.metadata_only, `${slug} ${crit}: ${u}`)
      }
    }
    assert.ok(r.scoring.edit_history.length >= 1, slug)
    for (const h of r.scoring.edit_history) {
      assert.equal(h.band_from, null, slug); assert.match(h.edited_why, tag, `${slug} ${h.criterion}`)
      assert.equal(h.band_to, r.scoring.criteria[h.criterion].band, `${slug} ${h.criterion}`)
      assert.match(r.scoring.criteria[h.criterion].reason, tag)
    }
    assert.doesNotMatch(JSON.stringify(r.scoring), /landmark/, slug)
    for (const s of r.sources || []) {
      assert.equal(s.confirmed_by, '', slug); assert.equal(s.confirmed_at, '', slug)
      if (s.type === 'lead') { assert.equal(s.supports, null, slug); assert.equal(s.fetch_ok, false, slug) }
      if (s.fetch_ok && !s.metadata_only && s.type !== 'lead' && !(s.url || '').startsWith('https://archive.org/')) assert.ok(s.archive_url && s.archive_captured_on, `${slug} snapshot ${s.url}`)
    }
  }
  const ll: any = recs.find((x) => x.slug === 'joint-stock-limited-liability-company')!
  assert.ok(ll.sources.some((s: any) => s.type === 'primary' && (s.url || '').includes('legislation.gov.uk/ukpga/Vict/18-19/133') && /Portion of his Shares not paid up/.test(s.quote_or_value)))
  assert.ok(ll.sources.some((s: any) => s.supports === 'downside' && /taxpayer/.test(s.quote_or_value)))
  assert.equal(ll.scoring.criteria.depth.band, null)
  const sc: any = recs.find((x) => x.slug === 'intermodal-shipping-container')!
  assert.ok(sc.sources.some((s: any) => s.type === 'primary' && /heretofore been proposed/.test(s.quote_or_value)))
  assert.ok(sc.rejected_or_contradicted.some((x: any) => (x.url || '').includes('iso.org')))
  assert.equal(sc.scoring.criteria.recognition.band, null)
  const mc: any = recs.find((x) => x.slug === 'microcredit')!
  assert.equal(mc.scoring.criteria.originality.band, null)
  assert.equal(mc.scoring.criteria.recognition.band, '61-80')
  assert.ok(mc.sources.some((s: any) => s.supports === 'downside' && /small positive effects/.test(s.quote_or_value)))
  const al: any = recs.find((x) => x.slug === 'moving-assembly-line')!
  assert.equal(al.scoring.criteria.originality.band, '61-80')
  assert.match(al.scoring.criteria.originality.reason, /under Damon’s standing instruction of 14 Nov 2026/)
  assert.ok(al.sources.some((s: any) => s.type === 'primary' && s.url === 'https://archive.org/details/mylifework01ford' && s.supports === 'originality' && /Chicago packers/.test(s.quote_or_value)))
  assert.ok(al.sources.some((s: any) => (s.url || '').includes('guides.loc.gov') && s.supports === 'depth' && /93 minutes/.test(s.quote_or_value)))
  assert.ok(al.sources.some((s: any) => (s.url || '').includes('corporate.ford.com') && /thousands a day/.test(s.quote_or_value)))
  assert.ok(al.sources.some((s: any) => /Last Updated Feb 26, 2026/.test(s.source_note)))
  assert.ok(al.open_questions.some((q: string) => /Nothing in this record can be confirmed on The Henry Ford alone/.test(q)))
  assert.ok(sc.sources.some((s: any) => /to which they would be exposed/.test(s.quote_or_value)))
  assert.ok(sc.sources.some((s: any) => /36\.6-fold/.test(s.source_note)))
  assert.ok(sc.sources.some((s: any) => (s.url || '').includes('richmondfed.org') && !s.supports && s.context_only === true))
  assert.ok(sc.open_questions.some((q: string) => /cannot be confirmed on the unsourced 2015 PORTfolio figures/.test(q)))
  assert.match(mc.scoring.criteria.reach.reason, /Grameen-only floor/)
  assert.ok(mc.sources.some((s: any) => s.type === 'official' && s.supports === 'reach' && /46\.956 million borrowers/.test(s.what_it_supports)))
  assert.ok(mc.open_questions.some((q: string) => /26\.7–54/.test(q)))
  assert.ok(al.sources.some((s: any) => s.supports === 'downside' && /380 percent/.test(s.quote_or_value)))
  const ca: any = recs.find((x) => x.slug === 'comparative-advantage')!
  assert.equal(ca.scoring.criteria.originality.band, null)
  assert.ok(ca.sources.some((s: any) => s.type === 'lead' && (s.url || '').includes('books.google.com') && /not confirmed/.test(s.source_note)))
  assert.ok(ca.sources.some((s: any) => s.type === 'lead' && (s.url || '').includes('archive.org') && /1908/.test(s.source_note)))
  assert.ok(ca.sources.some((s: any) => (s.url || '').includes('wto.org') && /no date/.test(s.what_it_supports)))
  const de: any = recs.find((x) => x.slug === 'double-entry-bookkeeping')!
  assert.match(de.scoring.criteria.recognition.reason, /Highlights of the collection/)
  assert.doesNotMatch(JSON.stringify(de), /landmark/)
})

test('batch 7: social and political ideas ranges, official or primary evidence, standing-instruction tags and unconfirmed facts', () => {
  const expected: Record<string, [number, number]> = {
    'universal-declaration-of-human-rights': [32.5, 92], 'geneva-conventions': [35.5, 95], 'national-health-service': [39.9, 71], 'magna-carta': [33.5, 93],
  }
  const tag = /Band judgement by The Big Ideas bot under Damon’s standing instruction of 14 Nov 2026; Damon to review and can change/
  for (const [slug, [lo, hi]] of Object.entries(expected)) {
    const r: any = recs.find((x) => x.slug === slug)!
    assert.equal(r.research_status, 'sourced', slug)
    assert.equal(r.category_slug, 'social-and-political-ideas', slug)
    assert.deepEqual([recordBandRange(r).low, recordBandRange(r).high], [lo, hi], slug)
    assert.deepEqual([r.scoring.range.low, r.scoring.range.high], [lo, hi], slug)
    assert.deepEqual(validateRecord(r), [], slug)
    assert.ok(currentSummary(r).length > 400, slug)
    assert.equal(r.summaries.filter((s: any) => s.status === 'current').length, 1, slug)
    for (const [crit, c] of Object.entries<any>(r.scoring.criteria)) {
      if (!c.band) continue
      assert.ok(c.evidence_urls.length >= 1, `${slug} ${crit}`)
      for (const u of c.evidence_urls) {
        const s = (r.sources || []).find((x: any) => x.url === u && !x.context_only && x.supports === crit)
        assert.ok(s && (s.type === 'official' || s.type === 'primary') && s.fetch_ok && !s.metadata_only, `${slug} ${crit}: ${u}`)
      }
    }
    assert.ok(r.scoring.edit_history.length >= 1, slug)
    for (const h of r.scoring.edit_history) {
      assert.equal(h.band_from, null, slug); assert.match(h.edited_why, tag, `${slug} ${h.criterion}`)
      assert.equal(h.band_to, r.scoring.criteria[h.criterion].band, `${slug} ${h.criterion}`)
      assert.match(r.scoring.criteria[h.criterion].reason, tag)
    }
    assert.doesNotMatch(JSON.stringify(r), /Big Ideas bot, 14 Nov 2026/, slug)
    for (const s of r.sources || []) {
      assert.equal(s.confirmed_by, '', slug); assert.equal(s.confirmed_at, '', slug)
      if (s.type === 'lead') { assert.equal(s.supports, null, slug); assert.equal(s.fetch_ok, false, slug) }
      if (s.context_only) assert.equal(s.supports, null, slug)
      if (s.fetch_ok && !s.metadata_only && s.type !== 'lead') assert.ok((s.archive_url && s.archive_captured_on) || /No Wayback snapshot: the Wayback Machine save request failed/.test(s.source_note), `${slug} snapshot ${s.url}`)
    }
  }
  const ud: any = recs.find((x) => x.slug === 'universal-declaration-of-human-rights')!
  assert.ok(ud.sources.some((s: any) => s.type === 'primary' && /nr004388\.pdf$/.test(s.url) && /common standard of achievement/.test(s.quote_or_value)))
  assert.equal(ud.scoring.criteria.recognition.band, '81-100')
  assert.equal(ud.scoring.criteria.reach.band, null); assert.equal(ud.scoring.criteria.depth.band, null)
  const gc: any = recs.find((x) => x.slug === 'geneva-conventions')!
  assert.ok(gc.sources.some((s: any) => s.type === 'primary' && /red cross on a white ground/.test(s.quote_or_value)))
  assert.ok(gc.sources.some((s: any) => s.supports === 'recognition' && /principles of the Geneva Convention/.test(s.quote_or_value)))
  assert.equal(gc.scoring.criteria.reach.band, null); assert.equal(gc.scoring.criteria.originality.band, '61-80')
  const nhs: any = recs.find((x) => x.slug === 'national-health-service')!
  assert.ok(nhs.sources.some((s: any) => s.type === 'primary' && (s.url || '').includes('ukpga_19460081') && /free of charge/.test(s.quote_or_value)))
  assert.ok(nhs.sources.some((s: any) => s.supports === 'reach' && /62,878,777/.test(s.quote_or_value)))
  assert.ok(nhs.sources.some((s: any) => s.supports === 'downside' && /struggled with demand/.test(s.quote_or_value)))
  assert.equal(nhs.scoring.criteria.reach.band, '21-40'); assert.equal(nhs.scoring.criteria.enabling.band, null)
  assert.ok(!nhs.scoring.edit_history.some((h: any) => h.criterion === 'reach' || h.criterion === 'longevity'))
  const mc: any = recs.find((x) => x.slug === 'magna-carta')!
  assert.ok(mc.sources.some((s: any) => s.type === 'primary' && (s.url || '').includes('legislation.gov.uk/aep/Edw1cc1929/25/9') && /lawful judgment of his Peers/.test(s.quote_or_value)))
  assert.ok(mc.sources.filter((s: any) => s.supports === 'downside').length >= 2)
  assert.equal(mc.scoring.criteria.longevity.band, '81-100')
  assert.ok(!mc.scoring.edit_history.some((h: any) => h.criterion === 'longevity'))
})

test('batch 8: food and agriculture ranges, official or primary evidence, standing-instruction tags and unconfirmed facts', () => {
  const expected: Record<string, [number, number]> = {
    'haber-bosch-nitrogen-fixation': [47.8, 87], 'pasteurization': [30.6, 82], 'semi-dwarf-wheat': [35.8, 75], 'mechanical-refrigeration': [18.3, 98],
  }
  const tag = /Band judgement by The Big Ideas bot under Damon’s standing instruction of 14 Nov 2026; Damon to review and can change/
  for (const [slug, [lo, hi]] of Object.entries(expected)) {
    const r: any = recs.find((x) => x.slug === slug)!
    assert.equal(r.research_status, 'sourced', slug)
    assert.equal(r.category_slug, 'food-and-agriculture', slug)
    assert.deepEqual([recordBandRange(r).low, recordBandRange(r).high], [lo, hi], slug)
    assert.deepEqual([r.scoring.range.low, r.scoring.range.high], [lo, hi], slug)
    assert.deepEqual(validateRecord(r), [], slug)
    assert.ok(currentSummary(r).length > 400, slug)
    assert.equal(r.summaries.filter((s: any) => s.status === 'current').length, 1, slug)
    assert.ok(r.sources.some((s: any) => s.type === 'primary' && s.fetch_ok), `${slug} primary`)
    for (const [crit, c] of Object.entries<any>(r.scoring.criteria)) {
      if (!c.band) continue
      assert.ok(c.evidence_urls.length >= 1, `${slug} ${crit}`)
      for (const u of c.evidence_urls) {
        const s = (r.sources || []).find((x: any) => x.url === u && !x.context_only && x.supports === crit)
        assert.ok(s && (s.type === 'official' || s.type === 'primary') && s.fetch_ok && !s.metadata_only, `${slug} ${crit}: ${u}`)
      }
    }
    assert.ok(r.scoring.edit_history.length >= 1, slug)
    const latest: Record<string, any> = {}
    for (const h of r.scoring.edit_history) { assert.match(h.edited_why, tag, `${slug} ${h.criterion}`); latest[h.criterion] = h }
    for (const [crit, h] of Object.entries<any>(latest)) {
      assert.equal(h.band_to, r.scoring.criteria[crit].band, `${slug} ${crit}`)
      if (h.band_to) { assert.equal(h.band_from, null, slug); assert.match(r.scoring.criteria[crit].reason, tag) }
    }
    assert.doesNotMatch(JSON.stringify(r), /Big Ideas bot, 14 Nov 2026/, slug)
    for (const s of r.sources || []) {
      assert.equal(s.confirmed_by, '', slug); assert.equal(s.confirmed_at, '', slug)
      if (s.type === 'lead') { assert.equal(s.supports, null, slug); assert.equal(s.fetch_ok, false, slug) }
      if (s.context_only) assert.equal(s.supports, null, slug)
      if (s.fetch_ok && !s.metadata_only && s.type !== 'lead' && !(s.url || '').startsWith('https://archive.org/')) assert.ok((s.archive_url && s.archive_captured_on) || /No Wayback snapshot: the Wayback Machine save request failed/.test(s.source_note), `${slug} snapshot ${s.url}`)
    }
  }
  const hb: any = recs.find((x) => x.slug === 'haber-bosch-nitrogen-fixation')!
  assert.ok(hb.sources.some((s: any) => s.type === 'primary' && /haber-lecture\.pdf$/.test(s.url) && /Deville, Ramsay and Young/.test(s.quote_or_value)))
  assert.ok(hb.sources.some((s: any) => s.supports === 'downside'))
  assert.equal(hb.scoring.criteria.recognition.band, '81-100')
  assert.equal(hb.scoring.criteria.reach.band, null)
  assert.ok(hb.sources.every((s: any) => !(s.supports === 'reach')), 'no Haber-Bosch reach source is scored')
  assert.ok(hb.sources.some((s: any) => /basf\.com/.test(s.url) && s.context_only && /billions of people/.test(s.quote_or_value)))
  assert.ok(hb.sources.some((s: any) => /gpa_igr4_inf11/.test(s.url) && s.context_only && /other mineral fertilizer/.test(s.quote_or_value)))
  assert.ok(hb.sources.some((s: any) => s.type === 'lead' && /ngeo325/.test(s.url)))
  assert.ok(hb.scoring.criteria.longevity.evidence_urls.some((u: string) => u.includes('energy.gov')))
  assert.ok(hb.sources.some((s: any) => s.supports === 'longevity' && s.url.includes('energy.gov') && /standard approach to making ammonia is the Haber-Bosch process/.test(s.quote_or_value)))
  assert.doesNotMatch(hb.scoring.criteria.depth.reason, /crucial step/)
  assert.deepEqual(hb.scoring.criteria.depth.evidence_urls, ['https://www.nobelprize.org/uploads/2018/06/haber-lecture.pdf'])
  const hbReach = hb.scoring.edit_history.filter((h: any) => h.criterion === 'reach').pop()
  assert.equal(hbReach.band_from, '61-80'); assert.equal(hbReach.band_to, null)
  assert.ok(!hb.scoring.edit_history.some((h: any) => h.criterion === 'longevity' || h.criterion === 'recognition'))
  const pa: any = recs.find((x) => x.slug === 'pasteurization')!
  assert.ok(pa.sources.some((s: any) => s.type === 'primary' && /bub_gb_87UvAQAAMAAJ/.test(s.url) && /Appert/.test(s.quote_or_value)))
  assert.equal(pa.scoring.criteria.reach.band, null); assert.equal(pa.scoring.criteria.enabling.band, null)
  assert.ok(!pa.sources.some((s: any) => s.supports === 'downside'))
  const sd: any = recs.find((x) => x.slug === 'semi-dwarf-wheat')!
  assert.ok(sd.sources.some((s: any) => s.type === 'primary' && /borlaug\/lecture/.test(s.url) && /Norin 10/.test(s.quote_or_value)))
  assert.ok(sd.sources.some((s: any) => s.supports === 'downside'))
  assert.equal(sd.scoring.criteria.reach.band, null)
  const mr: any = recs.find((x) => x.slug === 'mechanical-refrigeration')!
  assert.ok(mr.sources.some((s: any) => s.type === 'primary' && /US8080\.pdf$/.test(s.url)))
  assert.ok(mr.sources.some((s: any) => s.supports === 'downside'))
  for (const c of ['reach', 'depth', 'enabling', 'recognition']) assert.equal(mr.scoring.criteria[c].band, null, c)
  assert.equal(mr.scoring.criteria.longevity.band, '81-100')
})

test('confirm checklist and status are generated from the records, with interested-party and not-confirmable flags', async () => {
  const { execFileSync } = await import('node:child_process')
  const ROOT = path.resolve(DIR, '../..')
  for (const script of ['scripts/gen-confirm-checklist.py', 'scripts/gen-launch-status.py']) {
    execFileSync('python3', [script, '--check', '--quiet'], { cwd: ROOT, stdio: 'pipe' }) // throws if the document is out of date
  }
  const doc = fs.readFileSync(path.join(ROOT, 'docs/launch-ideas/confirm-checklist.md'), 'utf8')
  assert.doesNotMatch(doc, /- \[x\]/i, 'nothing pre-ticked')
  const facts = recs.filter((r) => r.research_status === 'sourced').flatMap((r: any) => r.sources.filter((s: any) => s.type !== 'lead' && s.fetch_ok))
  assert.equal((doc.match(/^- \[ \]/gm) || []).length, facts.length)
  const section = (title: string) => { const i = doc.indexOf(`. ${title} (draft`); const j = doc.indexOf('\n## ', i); return doc.slice(i, j < 0 ? undefined : j) }
  const al = section('Moving assembly line')
  assert.match(al, /2 not-confirmable bands/)
  assert.match(al, /\*\*Recognition\*\* \(official\): The Henry Ford[^\n]*not confirmable on this source/)
  assert.match(al, /\*\*Longevity\*\* \(official\): The Henry Ford: many of the same foundational methods[^\n]*not confirmable on this source/)
  for (const line of al.split('\n').filter((l) => /^- \[ \] \*\*(Depth|Enabling)\*\*/.test(l))) assert.doesNotMatch(line, /not confirmable/, line)
  const mc = section('Microcredit')
  const grameen = mc.split('\n').filter((l) => l.startsWith('- [ ]') && l.includes('grameenbank.org.bd'))
  assert.ok(grameen.length >= 4); for (const l of grameen) assert.match(l, /operator’s own source/, l)
  for (const l of grameen.filter((x) => x.includes('**Longevity**'))) assert.match(l, /not confirmable on this source/, l)
  assert.match(mc, /1 not-confirmable band/)
  assert.match(mc, /Band call, longevity 61–80 \(not confirmable yet\)/)
  assert.ok(!grameen.some((l) => l.includes('**Reach**') && /not confirmable/.test(l)), 'reach stays confirmable via the MRA figure')
  const mcr: any = recs.find((x) => x.slug === 'microcredit')!
  assert.match(mcr.scoring.criteria.longevity.reason, /not confirmable on Grameen alone/)
  assert.equal(mcr.scoring.criteria.reach.band, '21-40')
  const hb: any = recs.find((x) => x.slug === 'haber-bosch-nitrogen-fixation')!
  assert.match(hb.scoring.tie_break_notes, /Missing: reach/)
  const basf = hb.sources.find((s: any) => s.url.includes('basf.com') && s.supports === 'longevity')
  assert.doesNotMatch(basf.quote_or_value + basf.what_it_supports, /billions/)
  const doe = hb.sources.find((s: any) => s.url.includes('energy.gov'))
  assert.equal(doe.quote_or_value, 'The standard approach to making ammonia is the Haber-Bosch process.')
  assert.match(doe.source_note, /unsourced background/)
  const unep = hb.sources.find((s: any) => s.url.includes('gpa_igr4_inf11'))
  assert.match(unep.source_note, /“Around 2% of world energy use is dedicated specifically to the industrial manufacture of Nr, mainly through the Haber-Bosch process, so that Nr prices are closely coupled to global energy prices\.”/)
  assert.match(section('Haber-Bosch nitrogen fixation'), /Question: Reach has no band/)
})
