import assert from 'node:assert/strict'
import { test } from 'node:test'
import { splitFacts, scoringFacts } from '../src/lib/facts.ts'
const all = [
  { kind: 'impact', status: 'confirmed', supports: 'reach' },
  { kind: 'downside', status: 'confirmed', supports: 'reach' },
  { kind: 'impact', status: 'pending', supports: 'reach' },
  { kind: 'downside', status: 'pending', supports: null },
]
test('only confirmed facts shown; downsides separate', () => {
  const r = splitFacts(all); assert.equal(r.facts.length, 1); assert.equal(r.downsides.length, 1)
})
test('downsides never feed scoring', () => {
  const s = scoringFacts(all); assert.equal(s.length, 1); assert.ok(s.every((f) => f.kind !== 'downside'))
})
