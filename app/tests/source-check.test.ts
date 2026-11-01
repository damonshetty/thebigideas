import { test } from 'node:test'
import assert from 'node:assert/strict'
// @ts-ignore plain JS module shared with the script
import { verdictOf, needsCheck, staleFacts } from '../scripts/source-verdict.mjs'
test('source check verdicts: dead, redirected, blocked, ok', () => {
  assert.equal(verdictOf({ url: 'https://a.test/x', status: 404 }), 'dead')
  assert.equal(verdictOf({ url: 'https://a.test/x', status: 200, final: 'https://b.test/y' }), 'redirected')
  assert.equal(verdictOf({ url: 'http://a.test/x', status: 200, final: 'https://www.a.test/x/' }), 'ok', 'http→https, www and trailing slash are not a real move')
  assert.equal(verdictOf({ url: 'https://a.test/x', status: 403 }), 'blocked')
  assert.equal(verdictOf({ url: 'https://a.test/x', status: 0, err: 'ENOTFOUND' }), 'no-response')
  assert.equal(needsCheck('dead'), true); assert.equal(needsCheck('ok'), false)
})
test('stale facts: older than a year', () => {
  const now = new Date('2026-11-01')
  assert.deepEqual(staleFacts([{ id: 1, checkedOn: '2025-10-01' }, { id: 2, checkedOn: '2026-06-01' }, { id: 3 }], now).map((f: any) => f.id), [1])
})
