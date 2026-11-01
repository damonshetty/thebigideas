import { test } from 'node:test'
import assert from 'node:assert/strict'
import { gapTotals, quality } from '../src/lib/quality'
test('quality: missing criteria, downsides, stale and unconfirmed facts', () => {
  const ideas = [{ id: 1, title: 'B', slug: 'b', status: 'draft', isExample: false }, { id: 2, title: 'A', slug: 'a', status: 'draft', isExample: false }]
  const facts = [{ ideaId: 1, supports: 'reach', kind: 'impact', status: 'confirmed', checkedOn: '2026-11-01' },
    { ideaId: 1, supports: 'depth', kind: 'impact', status: 'unconfirmed', checkedOn: '2026-11-01' },
    { ideaId: 1, supports: null, kind: 'downside', status: 'confirmed', checkedOn: '2020-01-01' }]
  const r = quality(ideas, facts, new Map([[1, 2]]), new Date('2026-11-01'))
  assert.equal(r[0].title, 'A'); assert.equal(r[0].covered, 0)
  const b = r[1]; assert.equal(b.covered, 1); assert.ok(b.missing.includes('depth'), 'unconfirmed does not count'); assert.equal(b.downsides, 1); assert.equal(b.stale, 1); assert.equal(b.openLeads, 2)
  assert.equal(gapTotals(r).reach, 1); assert.equal(gapTotals(r).depth, 2)
})
