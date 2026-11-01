import { test } from 'node:test'
import assert from 'node:assert/strict'
import { whoInvented } from '../src/lib/whoInvented'
const ok = { field: 'first_patent', value: '1876', status: 'confirmed', sourceType: 'official', sourceUrl: 'https://example.test/a', checkedOn: '2026-10-01' }
test('who invented: a seeded unconfirmed fact never shows; leads and unsourced facts neither', () => {
  const v = whoInvented({ credits: [{ name: 'A', sourceUrl: 'https://example.test/c' }, { name: 'No source' }], creditType: 'single' },
    [ok, { ...ok, value: 'UNCONFIRMED-MARKER', status: 'unconfirmed' }, { ...ok, value: 'LEAD', sourceType: 'lead' }, { ...ok, value: 'NOURL', sourceUrl: '' }])
  assert.deepEqual(v.facts.map((f) => f.value), ['1876'])
  assert.equal(v.hiddenFacts, 3)
  assert.deepEqual(v.credits.list.map((c) => c.name), ['A'], 'unsourced credit hidden')
})
