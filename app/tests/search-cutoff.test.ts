import assert from 'node:assert/strict'
import fs from 'node:fs'
import { test } from 'node:test'
import { SITE_VECTOR_MAX_DISTANCE } from '../src/lib/embeddings/constants.mjs'
import { negatives, positives } from '../src/lib/embeddings/eval/labels.mjs'
import { falseMatchRate, precisionAt, recallAt, reciprocalRank } from '../src/lib/embeddings/eval/metrics.mjs'

test('precision, recall, MRR and the false-match rate', () => {
  assert.equal(precisionAt(['penicillin'], ['penicillin'], 5), 1)
  assert.equal(precisionAt([], ['penicillin'], 5), 0)
  assert.equal(precisionAt(['penicillin', 'telephone'], ['penicillin'], 5), 0.5)
  assert.equal(recallAt(['telephone', 'penicillin'], ['penicillin'], 10), 1)
  assert.equal(recallAt(['telephone'], ['penicillin', 'pasteurization'], 10), 0)
  assert.equal(reciprocalRank(['telephone', 'penicillin'], ['penicillin']), 0.5)
  assert.equal(reciprocalRank(['telephone'], ['penicillin']), 0)
  assert.equal(falseMatchRate([0, 0, 0]), 0)
  assert.equal(falseMatchRate([0, 2]), 0.5)
})

test('the documented cutoff matches the gate', () => {
  const baseline = JSON.parse(fs.readFileSync(new URL('../src/lib/embeddings/eval/cutoff-baseline.json', import.meta.url), 'utf8'))
  const doc = fs.readFileSync(new URL('../../docs/search-cutoff.md', import.meta.url), 'utf8')
  assert.equal(SITE_VECTOR_MAX_DISTANCE, baseline.cutoff)
  assert.equal(baseline.falseMatchRate, 0)
  assert.ok(positives.length >= 20)
  assert.ok(negatives.some((row) => row.kind === 'nonsense' && row.query === 'zzqqxx'))
  assert.ok(negatives.some((row) => row.kind === 'off-topic'))
  assert.ok(negatives.some((row) => row.kind === 'near-miss'))
  assert.ok(positives.some((row) => row.kind === 'misspelling'))
  assert.ok(positives.some((row) => row.kind === 'acronym' && row.query === 'TCP/IP'))
  assert.ok(positives.some((row) => row.query === 'jabs'))
  for (const bit of ['0.55', '0.907292', 'zzqqxx', 'jabs', 'Damon', 'nuclear family']) {
    assert.ok(doc.includes(bit), bit)
  }
})
