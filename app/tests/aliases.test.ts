import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
test('alias list: short names, no duplicates within an idea, no alias reused across ideas', () => {
  const m = JSON.parse(fs.readFileSync(new URL('../content/aliases.json', import.meta.url), 'utf8'))
  const seen = new Map<string, string>()
  for (const [slug, names] of Object.entries(m)) { if (slug.startsWith('_')) continue
    assert.match(slug, /^[a-z0-9-]+$/); assert.ok(Array.isArray(names) && (names as string[]).length)
    for (const n of names as string[]) { const k = n.toLowerCase(); assert.ok(n.length >= 2 && n.length <= 40, n)
      assert.ok(!seen.has(k), `${n} used for ${seen.get(k)} and ${slug}`); seen.set(k, slug) } }
  assert.deepEqual(m['ac-electrical-power-transmission'].slice(0, 2), ['AC', 'alternating current'])
})
