import { test } from 'node:test'
import assert from 'node:assert/strict'
import { computeScore, normaliseWeights, rankBy, compareByLow } from '../src/lib/scoring'
import { explore, reasonFor, parseWeights, formatWeights, explorerOn, explorerDraft, type ExploreIdea } from '../src/lib/weightExplorer'
const C = [{ key: 'reach', label: 'Reach', weight: 25 }, { key: 'depth', label: 'Depth of impact', weight: 25 }, { key: 'longevity', label: 'Longevity', weight: 15 },
  { key: 'enabling', label: 'Enabling power', weight: 15 }, { key: 'recognition', label: 'Recognition', weight: 10 }, { key: 'originality', label: 'Originality', weight: 10 }]
const idea = (id: string, v: Record<string, number | null>): ExploreIdea => ({ id, slug: id, title: id.toUpperCase(), subs: Object.entries(v).map(([key, value]) => ({ key, value })) })
// A: strong on reach; B: strong on recognition/originality; C: middling, no reach data.
const A = idea('a', { reach: 90, depth: 40, longevity: 50, enabling: 40, recognition: 20, originality: 20 })
const B = idea('b', { reach: 20, depth: 60, longevity: 60, enabling: 60, recognition: 95, originality: 95 })
const Cc = idea('c', { reach: null, depth: 70, longevity: 70, enabling: 70, recognition: 50, originality: 50 })
const w = (o: Record<string, number>) => C.map((c) => ({ key: c.key, weight: o[c.key] ?? c.weight }))
test('weights are scaled to whole numbers that total 100; all-zero is refused', () => {
  const n = normaliseWeights(w({ reach: 50, depth: 0, longevity: 0, enabling: 0, recognition: 25, originality: 25 }))!
  assert.deepEqual(n.map((x) => x.weight), [50, 0, 0, 0, 25, 25])
  assert.equal(normaliseWeights(w({ reach: 1, depth: 1, longevity: 1, enabling: 0, recognition: 0, originality: 0 }))!.reduce((s, x) => s + x.weight, 0), 100)
  assert.equal(normaliseWeights(C.map((c) => ({ key: c.key, weight: 0 }))), null)
})
test('official weights reproduce the official order exactly (same engine and sort)', () => {
  const r = explore([A, B, Cc], C, w({}))
  const official = [A, B, Cc].map((i) => ({ i, calc: computeScore(C, i.subs) })).sort((x, y) => compareByLow(x.calc, y.calc)).map((x) => x.i.id)
  assert.deepEqual(r.rows.map((x) => x.idea.id), official)
  assert.ok(r.same); assert.ok(r.rows.every((x) => x.delta === 0 && x.reason === null))
  assert.deepEqual(rankBy([A, B, Cc], C).map((x) => x.item.id), official)
})
test('reorder and reasons: weighting Reach up lifts the idea strong on Reach', () => {
  const start = explore([A, B, Cc], C, w({})).rows.map((x) => x.idea.id)
  const r = explore([A, B, Cc], C, w({ reach: 100, depth: 0, longevity: 0, enabling: 0, recognition: 0, originality: 0 }))
  assert.equal(r.rows[0].idea.id, 'a'); assert.ok(!r.same)
  const a = r.rows.find((x) => x.idea.id === 'a')!
  assert.equal(a.delta, start.indexOf('a') + 1 - 1)
  assert.match(a.reason!, /^Up \d+ places? because you weighted Reach higher, and it scores high on Reach \(90, against an average of 37 here\)\.$/)
  const c = r.rows.find((x) => x.idea.id === 'c')!
  if (c.delta < 0) assert.match(c.reason!, /because you weighted .* lower, and it scores high on|no sourced data on Reach, which counts as 0 at the low end/)
})
test('reason text: missing data and down moves are explained plainly', () => {
  const off = C.map((c) => ({ key: c.key, weight: c.weight })), mine = normaliseWeights(w({ reach: 100, depth: 0, longevity: 0, enabling: 0, recognition: 0, originality: 0 }))!
  const labels = Object.fromEntries(C.map((c) => [c.key, c.label]))
  assert.equal(reasonFor(Cc, -2, [A, B, Cc], off, mine, labels), 'Down 2 places because you weighted Reach higher, and it has no sourced data on Reach, which counts as 0 at the low end.')
  assert.match(reasonFor(B, -1, [A, B, Cc], off, mine, labels)!, /^Down 1 place because you weighted (Reach higher, and it scores low on Reach \(20, against an average of 37 here\)|.* lower, and it scores high on .*)\.$/)
  assert.equal(reasonFor(A, 0, [A, B, Cc], off, mine, labels), null)
})
test('empty list and share URL round-trip', () => {
  assert.deepEqual(explore([], C, w({})).rows, [])
  const mine = w({ reach: 40, originality: 30 })
  assert.deepEqual(parseWeights(formatWeights(mine), C), mine)
  assert.equal(parseWeights('reach:40', C), null); assert.equal(parseWeights('reach:x,depth:1', C), null); assert.equal(parseWeights(null, C), null)
})
test('flag is off by default; draft data never in portfolio mode', () => {
  assert.equal(explorerOn({}), false); assert.equal(explorerOn({ TBI_WEIGHT_EXPLORER: 'on' }), true)
  assert.equal(explorerDraft({ TBI_WEIGHT_EXPLORER: 'on' }), false)
  assert.equal(explorerDraft({ TBI_WEIGHT_EXPLORER: 'draft' }), true)
  assert.equal(explorerDraft({ TBI_WEIGHT_EXPLORER: 'draft', PORTFOLIO_MODE: 'true' }), false)
})
