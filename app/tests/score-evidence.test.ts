import { test } from 'node:test'
import assert from 'node:assert/strict'
import { scoreEvidenceProblems } from '../src/lib/scoreEvidence'
const F = (id: number, o: any = {}) => ({ id, idea: 1, status: 'confirmed', sourceType: 'primary', kind: 'impact', supports: 'reach', ...o })
test('a sub-score citing a confirmed primary or official fact for that criterion passes', () => {
  assert.deepEqual(scoreEvidenceProblems(1, [{ key: 'reach', value: 70, evidence: [1] }], [F(1)]), [])
  assert.deepEqual(scoreEvidenceProblems(1, [{ key: 'reach', value: 70, evidence: [{ id: 2 }] }], [F(2, { sourceType: 'official' })]), [])
})
test('blank sub-scores need no evidence', () => { assert.deepEqual(scoreEvidenceProblems(1, [{ key: 'reach', value: null }], []), []) })
test('no evidence is blocked', () => { assert.match(scoreEvidenceProblems(1, [{ key: 'reach', value: 70 }], [])[0], /cites no fact/) })
test('secondary-only evidence is blocked', () => {
  assert.match(scoreEvidenceProblems(1, [{ key: 'reach', value: 70, evidence: [3] }], [F(3, { sourceType: 'secondary' })])[0], /secondary facts do not count/)
})
test('unconfirmed, lead, downside, wrong criterion or other-idea facts are blocked', () => {
  for (const f of [F(4, { status: 'unconfirmed' }), F(4, { sourceType: 'lead' }), F(4, { kind: 'downside' }), F(4, { supports: 'depth' }), F(4, { idea: 2 })])
    assert.equal(scoreEvidenceProblems(1, [{ key: 'reach', value: 70, evidence: [4] }], [f]).length, 1)
})
test('one qualifying fact among secondary ones is enough', () => {
  assert.deepEqual(scoreEvidenceProblems(1, [{ key: 'reach', value: 70, evidence: [3, 1] }], [F(3, { sourceType: 'secondary' }), F(1)]), [])
})
import { factChangeBreaks } from '../src/lib/scoreEvidence'
test('citing a fact that has been deleted is blocked with a clear reason', () => {
  assert.match(scoreEvidenceProblems(1, [{ key: 'reach', value: 70, evidence: [999] }], [])[0], /no longer exist/)
})
test('factChangeBreaks: unconfirm, relabel, move, re-criterion or delete of the only evidence breaks the score', () => {
  const sc = [{ id: 9, idea: 1, subScores: [{ key: 'reach', value: 70, evidence: [1] }] }]
  for (const next of [F(1, { status: 'unconfirmed' }), F(1, { sourceType: 'secondary' }), F(1, { idea: 2 }), F(1, { supports: 'depth' }), null])
    assert.deepEqual(factChangeBreaks(1, next, sc, [F(1)]).map((s) => s.id), [9])
})
test('factChangeBreaks: harmless edits, backed-up evidence and uncited facts do not break', () => {
  const sc = [{ id: 9, idea: 1, subScores: [{ key: 'reach', value: 70, evidence: [1, 2] }] }]
  assert.equal(factChangeBreaks(1, F(1, { value: 'x' }), sc, [F(1), F(2)]).length, 0)
  assert.equal(factChangeBreaks(1, null, sc, [F(1), F(2)]).length, 0, 'fact 2 still qualifies')
  assert.equal(factChangeBreaks(5, null, sc, [F(1), F(2), F(5)]).length, 0, 'not cited')
})
