import { test } from 'node:test'
import assert from 'node:assert/strict'
import { familyTree, forAgainst, isPublicArg } from '../src/lib/relations'
const L = (o: any) => ({ id: 1, relation: 'built_on', status: 'confirmed', sourceUrl: 'https://s.org', checkedOn: '2026-11-01', ...o })
test('family tree shows only confirmed, sourced links between published ideas', () => {
  const pub = new Set(['1', '2', '3', '4'])
  const t = familyTree(1, [L({ from: 1, to: 2 }), L({ from: 3, to: 1, relation: 'inspired_by' }), L({ from: 1, to: 4, sourceUrl: '' }), L({ from: 1, to: 4, status: 'lead' }),
    L({ from: 1, to: 9 }), L({ from: 1, to: 2, checkedOn: null }), L({ from: 1, to: 1 })], pub)
  assert.equal(t.parents.length, 1); assert.equal(t.parents[0].label, 'Built on')
  assert.equal(t.children.length, 1); assert.equal(t.children[0].label, 'Inspired')
  assert.equal(t.hidden, 5)
})
test('for/against: sourced needs fact or source+date; opinion needs moderation and a member', () => {
  const base = { id: 1, side: 'for', text: 'x', status: 'published' } as any
  assert.ok(isPublicArg({ ...base, kind: 'sourced', sourceUrl: 'https://a', checkedOn: '2026-01-01' }))
  assert.ok(!isPublicArg({ ...base, kind: 'sourced', sourceUrl: 'https://a' }))
  assert.ok(isPublicArg({ ...base, kind: 'sourced', fact: { status: 'confirmed', sourceUrl: 'https://f' } }))
  assert.ok(!isPublicArg({ ...base, kind: 'sourced', fact: { status: 'draft', sourceUrl: 'https://f' } }))
  assert.ok(!isPublicArg({ ...base, kind: 'sourced', sourceUrl: 'javascript:alert(1)', checkedOn: '2026-01-01' }))
  assert.ok(isPublicArg({ ...base, kind: 'opinion', user: 5 }))
  assert.ok(!isPublicArg({ ...base, kind: 'opinion', user: 5, status: 'pending' }))
  const r = forAgainst([{ ...base, kind: 'opinion', user: 1, id: 'o' }, { ...base, kind: 'sourced', sourceUrl: 'https://a', checkedOn: 'd', id: 's' }, { ...base, side: 'against', kind: 'opinion', user: 1, id: 'a' }])
  assert.deepEqual(r.for.map((a) => a.id), ['s', 'o']); assert.equal(r.against.length, 1)
})
