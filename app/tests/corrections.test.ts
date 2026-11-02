import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseCorrection, similarPayload } from '../src/lib/corrections'
test('note is required, 10 to 2000 chars', () => {
  assert.equal(parseCorrection({ note: 'short' }).ok, false)
  assert.equal(parseCorrection({ note: 'x'.repeat(2001) }).ok, false)
  const r = parseCorrection({ note: '  The year should be 1888.  ' }); assert.ok(r.ok); if (r.ok) { assert.equal(r.data.note, 'The year should be 1888.'); assert.equal(r.data.sourceUrl, null) }
})
test('source URL optional, http(s) only, no credentials', () => {
  for (const bad of ['javascript:alert(1)', 'ftp://x.org/a', 'not a url', 'https://u:p@x.org/', 'https://x.org/' + 'a'.repeat(500)])
    assert.equal(parseCorrection({ note: 'A valid note here', sourceUrl: bad }).ok, false, bad)
  const r = parseCorrection({ note: 'A valid note here', sourceUrl: 'https://patents.google.com/patent/US382280A' })
  assert.ok(r.ok && r.data.sourceUrl === 'https://patents.google.com/patent/US382280A')
})
test('only minimum fields kept', () => {
  const r = parseCorrection({ note: 'A valid note here', email: 'a@b.c', name: 'x', status: 'published' })
  assert.ok(r.ok); if (r.ok) assert.deepEqual(Object.keys(r.data).sort(), ['note', 'sourceUrl'])
})
test('similar payload: titles and links only', () => {
  assert.deepEqual(similarPayload([{ slug: 'a', title: 'A', summary: 's', isExample: true, score: 1 } as any]), [{ slug: 'a', title: 'A' }])
})
