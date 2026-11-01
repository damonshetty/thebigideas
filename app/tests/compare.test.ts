import { test } from 'node:test'
import assert from 'node:assert/strict'
import { rankBy, underrated, movers } from '../src/lib/compare'
const DAY = 86400000, NOW = Date.UTC(2026, 10, 1)
test('rankBy: higher first, ties share a rank', () => {
  assert.deepEqual(rankBy([{ i: 'a', v: 5 }, { i: 'b', v: 9 }, { i: 'c', v: 5 }], (x) => x.i, (x) => x.v), [{ id: 'b', rank: 1 }, { id: 'a', rank: 2 }, { id: 'c', rank: 2 }])
})
test('underrated: only ideas in both ranks, gap at least minGap, biggest gap first', () => {
  const score = [{ id: 'a', rank: 1 }, { id: 'b', rank: 2 }, { id: 'c', rank: 3 }, { id: 'x', rank: 4 }]
  const crowd = [{ id: 'c', rank: 1 }, { id: 'b', rank: 4 }, { id: 'a', rank: 9 }]
  assert.deepEqual(underrated(score, crowd), [{ id: 'a', scoreRank: 1, crowdRank: 9, gap: 8 }])
  assert.deepEqual(underrated(score, []), [], 'no crowd data, nothing claimed')
})
test('movers: compares the rank 30 days ago (ballots cast by then) with now; needs enough ballots at both times', () => {
  const b = (n: number, daysAgo: number) => Array.from({ length: n }, () => ({ createdAt: new Date(NOW - daysAgo * DAY) }))
  const m = new Map([['old', b(5, 40)], ['rising', [...b(3, 40), ...b(10, 1)]], ['new', b(9, 1)]])
  const r = movers(m, { halfLifeDays: 365, minBallots: 3 }, NOW)
  assert.deepEqual(r.map((x) => [x.id, x.was, x.now]), [['old', 1, 3], ['rising', 2, 1]])
  assert.ok(!r.some((x) => x.id === 'new'), 'not ranked 30 days ago, so not a mover')
  assert.deepEqual(movers(new Map(), { halfLifeDays: 365, minBallots: 3 }, NOW), [])
})
