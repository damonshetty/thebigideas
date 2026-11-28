/** Idea search: close spellings and aliases, plus keyword full-text fused with meaning (vector) search.
 *  Published ideas only. If the vector table or the local model is missing, the spelling search still answers. */
import { portfolioMode, portfolioIdeaSql } from './portfolio'
import { SITE_VECTOR_MAX_DISTANCE } from './embeddings/constants.mjs'
import { embedWithProvider } from './embeddings/provider.mjs'
import { hasEmbeddings, keywordIds, vectorIds } from './embeddings/rank.mjs'
import { rrf } from './embeddings/rrf.mjs'

type Q = { query(sql: string, args?: unknown[]): Promise<{ rows: any[] }> }
export const normaliseQuery = (q: unknown) => String(q ?? '').normalize('NFKC').replace(/[\u0000-\u001f%_\\]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80)
export type Hit = { slug: string; title: string; summary: string | null; isExample: boolean; matchedAlias: string | null; score: number }

async function lexicalSearch(db: Q, q: string, portfolio: boolean): Promise<Hit[]> {
  // A multi-word query that is not contained in the title, summary or alias is kept
  // only when every content word is itself close to that text. Otherwise "nuclear family"
  // matches nuclear fission on the one shared word. A saved alias or a full phrase still counts.
  const { rows } = await db.query(`
    WITH q AS (SELECT lower(unaccent($1)) AS t),
    toks AS (
      SELECT tok FROM regexp_split_to_table((SELECT t FROM q), '[^a-z0-9]+') AS tok
      WHERE char_length(tok) > 2
        AND tok NOT IN ('the','and','for','that','with','from','this','are','was','were','into','about','you','can','how','not','but','its','their','who','what','when','where','have','has','had','been','they','them','your','our','than','then')
    ),
    al AS (SELECT a._parent_id AS id, a.name, word_similarity((SELECT t FROM q), lower(unaccent(a.name))) AS s,
                  (lower(unaccent(a.name)) LIKE '%' || (SELECT t FROM q) || '%') AS sub FROM ideas_aliases a),
    best AS (SELECT DISTINCT ON (id) id, name, s, sub FROM al ORDER BY id, sub DESC, s DESC)
    SELECT i.slug, i.title, i.summary, i.is_example AS "isExample",
      CASE WHEN b.sub OR b.s > word_similarity((SELECT t FROM q), lower(unaccent(i.title))) THEN b.name END AS "matchedAlias",
      GREATEST(
        CASE WHEN lower(unaccent(i.title)) LIKE '%' || (SELECT t FROM q) || '%' THEN 1 ELSE 0 END,
        CASE WHEN b.sub THEN 0.95 ELSE 0 END,
        word_similarity((SELECT t FROM q), lower(unaccent(i.title))),
        COALESCE(b.s, 0) * 0.95,
        CASE WHEN lower(unaccent(coalesce(i.summary, ''))) LIKE '%' || (SELECT t FROM q) || '%' THEN 0.6 ELSE 0 END
      )::float AS score
    FROM ideas i LEFT JOIN best b ON b.id = i.id
    WHERE i.status = 'published'${portfolio ? ` AND ${portfolioIdeaSql('i')}` : ''}
      AND NOT (
        (SELECT count(*) FROM toks) >= 2
        AND lower(unaccent(i.title)) NOT LIKE '%' || (SELECT t FROM q) || '%'
        AND lower(unaccent(coalesce(i.summary, ''))) NOT LIKE '%' || (SELECT t FROM q) || '%'
        AND NOT COALESCE(b.sub, false)
        AND EXISTS (
          SELECT 1 FROM toks
          WHERE word_similarity(tok, lower(unaccent(i.title || ' ' || coalesce(i.summary, '') || ' ' || coalesce(b.name, '')))) < 0.45
            AND strpos(lower(unaccent(i.title || ' ' || coalesce(i.summary, '') || ' ' || coalesce(b.name, ''))), tok) = 0
        )
      )
    ORDER BY score DESC, i.title LIMIT 200`, [q])
  // 0.50 is where the nonsense word "blorp" matches "blood". The misspellings we keep
  // (penicilin, telegrafe, pasterization, and a two-word typo such as "wireles widgit") score 0.60 or higher.
  return rows.filter((r) => r.score >= 0.55)
}

async function meaningLists(db: Q, q: string, portfolio: boolean) {
  if (!(await hasEmbeddings(db, 'idea'))) return null
  const [vector] = await embedWithProvider([q])
  if (!vector) return null
  const opts = { kind: 'idea' as const, publishedOnly: true, portfolio, limit: 20 }
  const keyword = await keywordIds(db, q, opts)
  const nearest = await vectorIds(db, vector, { ...opts, distanceCutoff: SITE_VECTOR_MAX_DISTANCE })
  return { keyword, nearest }
}

export async function searchIdeas(db: Q, raw: unknown, limit = 20, portfolio = portfolioMode()): Promise<Hit[]> {
  const q = normaliseQuery(raw)
  if (q.length < 2) return []
  let keyword: string[] = []
  let nearest: string[] = []
  try {
    const lists = await meaningLists(db, q, portfolio)
    if (lists) ({ keyword, nearest } = lists)
  } catch {
    // Spelling search still answers when the model or the vector table is unavailable.
  }
  // Spelling search runs last so a database without vectors still ends on this statement.
  const lexical = await lexicalSearch(db, q, portfolio)
  if (!keyword.length && !nearest.length) return lexical.slice(0, limit)

  const bySlug = new Map(lexical.map((hit) => [hit.slug, hit]))
  const fused = rrf([lexical.map((hit) => hit.slug), keyword, nearest])
  const missing = fused.map((row) => row.id).filter((slug) => !bySlug.has(slug))
  if (missing.length) {
    const { rows } = await db.query(
      `SELECT i.slug, i.title, i.summary, i.is_example AS "isExample"
       FROM ideas i
       WHERE i.slug = ANY($1) AND i.status = 'published'${portfolio ? ` AND ${portfolioIdeaSql('i')}` : ''}`,
      [missing],
    )
    for (const row of rows) bySlug.set(row.slug, { ...row, matchedAlias: null, score: 0 })
  }
  const hits: Hit[] = []
  for (const row of fused) {
    const hit = bySlug.get(row.id)
    if (!hit) continue
    hits.push({ ...hit, score: row.score })
    if (hits.length >= limit) break
  }
  return hits
}
