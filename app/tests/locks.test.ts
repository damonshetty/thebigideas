import { test } from 'node:test'
import assert from 'node:assert/strict'
import { lockFacts } from '../src/lib/locks'
test('lockFacts takes a row lock in the request transaction', async () => {
  const seen: string[] = []
  const req = { transactionID: Promise.resolve('t1'), payload: { db: { sessions: { t1: { db: { execute: async (q: any) => { seen.push(JSON.stringify(q)) } } } } } } }
  assert.equal(await lockFacts(req, [3, '1', 3], 'update'), true)
  assert.match(seen[0], /select id from facts where id in \(1,3\) order by id for update/)
  assert.equal(await lockFacts(req, [2], 'share'), true); assert.match(seen[1], /for share/)
})
test('lockFacts reports no lock without a transaction, and ignores non-integer ids', async () => {
  assert.equal(await lockFacts({ payload: { db: {} } }, [1], 'update'), false)
  assert.equal(await lockFacts({}, ['x' as any], 'share'), true)
})
import { sortedIds, lockIdeas } from '../src/lib/locks'
test('ids are de-duplicated and sorted numerically before locking; ideas lock the ideas table', async () => {
  assert.deepEqual(sortedIds([10, '2', 2, 33, 'x' as any, 1]), [1, 2, 10, 33])
  const seen: string[] = []
  const req = { transactionID: Promise.resolve('t'), payload: { db: { sessions: { t: { db: { execute: async (q: any) => { seen.push(JSON.stringify(q)) } } } } } } }
  await lockIdeas(req, [9, 3], 'update'); assert.match(seen[0], /from ideas where id in \(3,9\) order by id for update/)
})
