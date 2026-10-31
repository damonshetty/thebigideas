import assert from 'node:assert/strict'
import { test } from 'node:test'
import { computeScore } from '../src/lib/scoring.ts'
const C = [{ key: 'reach', weight: 25 }, { key: 'depth', weight: 25 }, { key: 'longevity', weight: 15 }, { key: 'enabling', weight: 15 }, { key: 'recognition', weight: 10 }, { key: 'originality', weight: 10 }]
test('full data gives weighted total', () => {
  const r = computeScore(C, C.map((c) => ({ key: c.key, value: 50 })))
  assert.equal(r.total, 50); assert.equal(r.low, 50); assert.equal(r.high, 50)
})
test('missing data is not guessed, range widens', () => {
  const r = computeScore(C, [{ key: 'reach', value: 100 }])
  assert.equal(r.total, null); assert.equal(r.low, 25); assert.equal(r.high, 100); assert.equal(r.missing.length, 5)
})
test('weights must sum to 100', () => assert.throws(() => computeScore([{ key: 'a', weight: 50 }], [])))
test('out of range rejected', () => assert.throws(() => computeScore(C, [{ key: 'reach', value: 120 }])))
