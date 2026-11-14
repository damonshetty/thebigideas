/** Idea search: tolerant of close spellings (trigram word similarity), accents, and known aliases. Published ideas only. */
import { portfolioMode, portfolioIdeaSql } from './portfolio'
type Q = { query(sql: string, args?: unknown[]): Promise<{ rows: any[] }> }
export const normaliseQuery = (q: unknown) => String(q ?? '').normalize('NFKC').replace(/[\u0000-\u001f%_\\]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80)
export type Hit = { slug: string; title: string; summary: string | null; isExample: boolean; matchedAlias: string | null; score: number }
export async function searchIdeas(db: Q, raw: unknown, limit = 20, portfolio = portfolioMode()): Promise<Hit[]> {
  const q = normaliseQuery(raw)
  if (q.length < 2) return []
  const { rows } = await db.query(`
    WITH q AS (SELECT lower(unaccent($1)) AS t),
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
    ORDER BY score DESC, i.title LIMIT 200`, [q])
  return rows.filter((r) => r.score >= 0.45).slice(0, limit)
}
