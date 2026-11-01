import { test } from 'node:test'
import assert from 'node:assert/strict'
import { packCards } from '../src/lib/teachers'
const f = (idea: number, value: string, status = 'confirmed') => ({ idea, field: 'x', value, status, sourceType: 'official', sourceUrl: 'https://example.test', checkedOn: '2026-10-01', kind: 'impact' })
test('teachers pack: published only, confirmed facts only, EXAMPLE fallback, honest empty', () => {
  const ideas = [{ id: 1, title: 'A', slug: 'a', status: 'published', type: 'invention' }, { id: 2, title: 'B', slug: 'b', status: 'published', type: 'invention' }, { id: 3, title: 'Draft', slug: 'd', status: 'draft', type: 'invention' }]
  const r = packCards(ideas, [f(1, 'yes'), f(1, 'UNCONFIRMED', 'unconfirmed'), f(3, 'draft')])
  assert.equal(r.mode, 'real'); assert.deepEqual(r.cards.map((c) => c.title), ['A', 'B']); assert.deepEqual(r.cards[0].facts.map((x) => x.value), ['yes']); assert.equal(r.cards[0].facts[0].secondary, false)
  assert.equal(packCards(ideas, [{ ...f(1, 's'), sourceType: 'secondary' }]).cards[0].facts[0].secondary, true)
  const ex = packCards([{ ...ideas[0], isExample: true }, { ...ideas[1], isExample: true }], [])
  assert.equal(ex.mode, 'example'); assert.ok(ex.cards.every((c) => c.isExample))
  assert.equal(packCards([ideas[2]], []).mode, 'empty')
})
