import { test } from 'node:test'
import assert from 'node:assert/strict'
import { lockFacts } from '../src/lib/locks'
test('lockFacts takes a row lock in the request transaction', async () => {
  const seen: string[] = []
  const req = { transactionID: Promise.resolve('t1'), payload: { db: { sessions: { t1: { db: { execute: async (q: any) => { seen.push(JSON.stringify(q)) } } } } } } }
  assert.equal(await lockFacts(req, [3, '1', 3], 'update'), true)
  assert.match(seen[0], /select id from facts where id in \(3,1\) order by id for update/)
  assert.equal(await lockFacts(req, [2], 'share'), true); assert.match(seen[1], /for share/)
})
test('lockFacts reports no lock without a transaction, and ignores non-integer ids', async () => {
  assert.equal(await lockFacts({ payload: { db: {} } }, [1], 'update'), false)
  assert.equal(await lockFacts({}, ['x' as any], 'share'), true)
})
