import assert from 'node:assert/strict'
import { test } from 'node:test'
import fs from 'node:fs'
import pg from 'pg'
import { searchIdeas, normaliseQuery } from '../src/lib/search.ts'
test('query normalised: trimmed, wildcards stripped, capped', () => {
  assert.equal(normaliseQuery('  a%b_c  '), 'a b c')
  assert.equal(normaliseQuery('x'.repeat(200)).length, 80)
})
const url = process.env.DATABASE_URL || (fs.existsSync('.env') ? fs.readFileSync('.env', 'utf8').match(/DATABASE_URL=(.*)/)?.[1] : undefined)
test('fuzzy + alias + accent search (EXAMPLE fixtures)', { skip: !url }, async () => {
  const pool = new pg.Pool({ connectionString: url })
  const slug = `example-search-${Date.now()}`
  try {
    const id = (await pool.query(`INSERT INTO ideas (title, slug, is_example, type, status, summary, updated_at, created_at) VALUES ('EXAMPLE Télégraphe machine', $1, true, 'invention', 'published', 'EXAMPLE fixture for search tests.', now(), now()) RETURNING id`, [slug])).rows[0].id
    await pool.query(`INSERT INTO ideas_aliases (_order, _parent_id, id, name) VALUES (1, $1, $2, 'EXAMPLE wireless widget')`, [id, `${slug}-a`])
    const top = async (q: string) => (await searchIdeas(pool, q)).find((h) => h.slug === slug)
    assert.ok(await top('telegraphe'), 'accent-insensitive')
    assert.ok(await top('telegrafe machin'), 'close spelling')
    const a = await top('wireles widgit'); assert.ok(a, 'alias with typos'); assert.equal(a!.matchedAlias, 'EXAMPLE wireless widget')
    assert.equal(await top('zzqqxx'), undefined, 'nonsense finds nothing')
    await pool.query(`UPDATE ideas SET status='draft' WHERE id=$1`, [id])
    assert.equal(await top('telegraphe'), undefined, 'drafts never appear')
    assert.deepEqual(await searchIdeas(pool, 'a'), [], 'too short')
  } finally {
    await pool.query(`DELETE FROM ideas_aliases WHERE id = $1`, [`${slug}-a`]); await pool.query(`DELETE FROM ideas WHERE slug = $1`, [slug]); await pool.end()
  }
})
