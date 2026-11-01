import { test } from 'node:test'
import assert from 'node:assert/strict'
import { creditsFor, isFlagged, mapFact, mapLead, parseCsv, slugify, sourceKind } from '../src/lib/researchImport'
const F = (o: any = {}) => ({ idea: 'X', claim: 'c', value: 'v "quoted"', criterion: 'reach', source_url: 'https://who.int/x', source_type: 'official (WHO)', checked_on: '2026-11-01', ...o })
test('csv parser handles quotes, commas and doubled quotes', () => {
  const r = parseCsv('a,b\n"x, y","say ""hi"""\n\n')
  assert.deepEqual(r, [{ a: 'x, y', b: 'say "hi"' }])
})
test('facts map criteria and downsides, keep verbatim value, source and date; flagged conflicts skipped', () => {
  const m: any = mapFact(F()); assert.equal(m.data.supports, 'reach'); assert.equal(m.data.value, 'v "quoted"'); assert.equal(m.data.checkedOn, '2026-11-01'); assert.equal(m.data.sourceUrl, 'https://who.int/x')
  const d: any = mapFact(F({ criterion: 'downside' })); assert.equal(d.data.kind, 'downside'); assert.equal(d.data.supports, null)
  assert.deepEqual(mapFact(F({ source_type: 'official - FLAG: conflicts with Ember' })), { skip: 'flagged conflict' })
  assert.ok(isFlagged({ source_type: 'x - FLAG: y' })); assert.ok(!isFlagged({ source_type: 'official (WHO) - burden context' }))
  assert.equal((mapFact(F({ source_url: 'ftp://x' })) as any).skip, 'missing source, date or claim')
  assert.equal((mapFact(F({ criterion: 'vibes' })) as any).skip, 'unknown criterion')
  assert.equal(mapFact(F()).data!.importKey, mapFact(F()).data!.importKey, 'stable key for idempotency')
})
test('source kinds: papers/patents/archives primary, never lead', () => {
  assert.equal(sourceKind('patent office (USPTO)'), 'primary'); assert.equal(sourceKind('original paper (publisher DOI record)'), 'primary')
  assert.equal(sourceKind('official award body'), 'official')
  assert.equal(sourceKind('official (IEEE History Center - IEEE Milestone citation)', 'https://ethw.org/Milestones:X'), 'secondary', 'IEEE wiki is secondary')
  assert.equal((mapFact(F()) as any).data.status, 'unconfirmed', 'imports always need staff confirmation')
})
test('shared credit only when the sourced facts are present', () => {
  const facts = [F({ idea: 'AC electrical power transmission', source_url: 'https://ethw.org/Milestones:Alternating_Current_Electrification,_1886' }),
    F({ idea: 'AC electrical power transmission', source_url: 'https://patents.google.com/patent/US382280A' })]
  const c: any = creditsFor('AC electrical power transmission', facts); assert.equal(c.creditType, 'shared'); assert.equal(c.credits.length, 2)
  assert.ok(c.credits.every((x: any) => x.sourceUrl && x.checkedOn))
  assert.equal(creditsFor('AC electrical power transmission', facts.slice(0, 1)), null)
  assert.equal(creditsFor('Penicillin', facts), null)
})
test('leads stay leads with outcome and checked-against note', () => {
  const l = mapLead({ idea: 'X', lead_claim: 'c', lead_url: 'https://en.wikipedia.org/x', status: 'weird', 'checked_against / note': 'n', checked_on: '2026-11-01' })
  assert.equal(l.outcome, 'unconfirmed'); assert.equal(l.checkedAgainst, 'n'); assert.equal(slugify('Internet Protocol / TCP'), 'internet-protocol-tcp')
})
