import { test } from 'node:test'
import assert from 'node:assert/strict'
import { publicName } from '../src/lib/access'
test('publicName hides names for minors and unknown age bands', () => {
  assert.equal(publicName({ ageBand: '13-17', displayName: 'Sam' }), 'Member')
  assert.equal(publicName({ ageBand: null, displayName: 'Sam' }), 'Member')
  assert.equal(publicName({ displayName: 'Sam' }), 'Member')
  assert.equal(publicName({ ageBand: '18+', displayName: 'Sam' }), 'Sam')
  assert.equal(publicName({ ageBand: '18+' }), 'Member')
})
