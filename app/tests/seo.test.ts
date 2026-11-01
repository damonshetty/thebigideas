import { test } from 'node:test'
import assert from 'node:assert/strict'
import { clip, abs, ideaArticleLd } from '../src/lib/seo'

test('clip leaves short titles alone', () => { assert.equal(clip('Penicillin'), 'Penicillin') })
test('clip cuts at a word boundary with an ellipsis, within the limit', () => {
  const t = clip('The discovery of the cosmic microwave background radiation')
  assert.ok(t.endsWith('…')); assert.ok(t.length <= 40); assert.equal(t, 'The discovery of the cosmic microwave…')
})
test('clip never leaves trailing punctuation before the ellipsis', () => { assert.equal(clip('Alpha beta, gamma delta epsilon zeta', 20), 'Alpha beta, gamma…') })
test('clip hard-cuts one very long word', () => { const t = clip('x'.repeat(60)); assert.equal(t.length, 40); assert.ok(t.endsWith('…')) })
test('home URL has no trailing slash; other paths are absolute', () => {
  assert.ok(!abs('/').endsWith('/')); assert.ok(abs('/idea/x').endsWith('/idea/x'))
})
test('Article dateModified is the facts-last-checked date', () => {
  const ld: any = ideaArticleLd({ title: 'T', slug: 't', createdAt: '2026-10-01T00:00:00Z' }, [], '2026-11-01')
  assert.equal(ld.dateModified, '2026-11-01'); assert.equal(ld.publisher.url, abs('/'))
  assert.equal((ideaArticleLd({ title: 'T', slug: 't' }, []) as any).dateModified, undefined)
})
