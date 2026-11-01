import assert from 'node:assert/strict'
import { test } from 'node:test'
import { voteWeight, peoplesScore, anomaly, accountOldEnough } from '../src/lib/votes.ts'
import { memoryStore } from '../src/lib/ratelimit.ts'
import { isBotUA } from '../src/lib/hits.ts'
const now = Date.parse('2026-10-31T12:00:00Z'), DAY = 86400000
test('vote weight halves each half-life', () => {
  assert.equal(voteWeight(new Date(now), 365, now), 1)
  assert.ok(Math.abs(voteWeight(new Date(now - 365 * DAY), 365, now) - 0.5) < 1e-9)
  assert.ok(Math.abs(voteWeight(new Date(now - 730 * DAY), 365, now) - 0.25) < 1e-9)
})
test('People’s rank hidden below minimum ballots', () => {
  const b = Array.from({ length: 4 }, () => ({ createdAt: new Date(now) }))
  assert.equal(peoplesScore(b, { halfLifeDays: 365, minBallots: 5 }, now).shown, false)
  assert.equal(peoplesScore([...b, { createdAt: new Date(now) }], { halfLifeDays: 365, minBallots: 5 }, now).shown, true)
})
const O = { maxVotesPerHourPerIdea: 20, maxNewAccountShare: 0.5, newAccountDays: 7, minSample: 5 }
test('anomaly: burst of votes flagged', () => {
  assert.equal(anomaly(Array.from({ length: 21 }, () => ({ createdAt: new Date(now - 60000) })), O, now).flagged, true)
  assert.equal(anomaly(Array.from({ length: 5 }, () => ({ createdAt: new Date(now - 60000), userCreatedAt: new Date(now - 100 * DAY) })), O, now).flagged, false)
})
test('anomaly: mostly new accounts flagged', () => {
  const b = Array.from({ length: 6 }, () => ({ createdAt: new Date(now - 60000), userCreatedAt: new Date(now - DAY) }))
  assert.equal(anomaly(b, O, now).flagged, true)
})
test('minimum account age', () => {
  assert.equal(accountOldEnough(new Date(now - 3600000), 24, now), false)
  assert.equal(accountOldEnough(new Date(now - 25 * 3600000), 24, now), true)
})
test('rate limiter (memory store)', async () => {
  const s = memoryStore()
  for (let i = 0; i < 3; i++) assert.equal(await s.hit('t', 3, 60, now), true)
  assert.equal(await s.hit('t', 3, 60, now), false)
  assert.equal(await s.hit('t', 3, 60, now + 61000), true)
})
test('bot user agents excluded from stats', () => {
  assert.equal(isBotUA('Mozilla/5.0 thebigideas-screenshot-bot/1.0'), true)
  assert.equal(isBotUA('Mozilla/5.0 (Windows NT 10.0) Firefox/130'), false)
})
