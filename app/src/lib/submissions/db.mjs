/**
 * Reads and writes for the duplicate check.
 * Published ideas and New Ideas come from search_embeddings (the meaning-search table).
 * Other submissions come from submission_embeddings. Unpublished titles are not returned
 * to the member; only the id is kept on the moderator's note.
 */
import { EMBEDDING_MODEL } from '../embeddings/constants.mjs'
import { vectorLiteral } from '../embeddings/rank.mjs'
import { LIKELY_DUPLICATE_DISTANCE, SHOW_MAX_DISTANCE } from './constants.mjs'
import { contentHash } from '../embeddings/hash.mjs'
import { normaliseTitle, submissionEmbeddingText, titlesLikelyDuplicate } from './text.mjs'

function kindOf(type) {
  return type === 'user_submitted' ? 'new-ideas' : 'published'
}

async function tableExists(db, name) {
  const reg = await db.query(`SELECT to_regclass($1) AS name`, [`public.${name}`])
  return Boolean(reg.rows[0]?.name)
}

function rankedIdea(row, title) {
  const distance = Number(row.distance)
  return {
    kind: kindOf(row.type),
    slug: row.slug,
    title: row.title,
    distance,
    likelyDuplicate: distance <= LIKELY_DUPLICATE_DISTANCE || titlesLikelyDuplicate(title, row.title),
  }
}

/** Nearest published ideas and New Ideas. Titles are public. The vector stays in Postgres. */
export async function nearestPublished(db, vector, title, limit = 20) {
  if (!vector || !(await tableExists(db, 'search_embeddings')) || !(await tableExists(db, 'ideas'))) return []
  const { rows } = await db.query(
    `SELECT e.slug, i.title, i.type, (e.embedding <=> $1::vector) AS distance
     FROM search_embeddings e
     JOIN ideas i ON i.slug = e.slug
     WHERE e.kind = 'idea' AND e.model = $2 AND i.status = 'published'
     ORDER BY e.embedding <=> $1::vector, e.slug
     LIMIT $3`,
    [vectorLiteral(vector), EMBEDDING_MODEL, limit],
  )
  return rows
    .map((row) => rankedIdea(row, title))
    .filter((row) => row.distance <= SHOW_MAX_DISTANCE || row.likelyDuplicate)
}

/**
 * Other submissions close to this one. The title is used to spot an exact copy,
 * then dropped: the moderator's note keeps the id, and the queue looks the title up.
 */
export async function nearestSubmissions(db, vector, title, exceptId, limit = 5) {
  if (!vector || !(await tableExists(db, 'submission_embeddings'))) return []
  const { rows } = await db.query(
    `SELECT s.id, s.title, (e.embedding <=> $1::vector) AS distance
     FROM submission_embeddings e
     JOIN submissions s ON s.id = e.submission_id
     WHERE e.model = $2 AND ($3::int IS NULL OR s.id <> $3)
     ORDER BY e.embedding <=> $1::vector, s.id
     LIMIT $4`,
    [vectorLiteral(vector), EMBEDDING_MODEL, exceptId ?? null, limit],
  )
  const out = []
  for (const row of rows) {
    const distance = Number(row.distance)
    const likely = distance <= LIKELY_DUPLICATE_DISTANCE || titlesLikelyDuplicate(title, row.title)
    if (distance > SHOW_MAX_DISTANCE && !likely) continue
    out.push({ kind: 'submission', id: row.id, distance, likelyDuplicate: likely })
  }
  return out
}

/** Same-title ideas the vector list may have ranked too far down to show. */
export async function exactTitleMatches(db, title, exceptId) {
  const norm = normaliseTitle(title)
  if (norm.length < 8) return []
  const ranked = []
  if (await tableExists(db, 'ideas')) {
    const { rows } = await db.query(
      `SELECT slug, title, type FROM ideas
       WHERE status = 'published'
         AND btrim(lower(regexp_replace(title, '[^[:alnum:]]+', ' ', 'g'))) = $1
       LIMIT 5`,
      [norm],
    )
    for (const row of rows) ranked.push({ kind: kindOf(row.type), slug: row.slug, title: row.title, distance: 0, likelyDuplicate: true })
  }
  if (await tableExists(db, 'submissions')) {
    const { rows } = await db.query(
      `SELECT id FROM submissions
       WHERE btrim(lower(regexp_replace(title, '[^[:alnum:]]+', ' ', 'g'))) = $1
         AND ($2::int IS NULL OR id <> $2)
       LIMIT 5`,
      [norm, exceptId ?? null],
    )
    for (const row of rows) ranked.push({ kind: 'submission', id: row.id, distance: 0, likelyDuplicate: true })
  }
  return ranked
}

/** What the review asks for on the live site: already-ranked hits, no vectors in the result. */
export async function loadNeighbours(db, { vector, title, exceptId } = {}) {
  const [published, submissions, exact] = await Promise.all([
    nearestPublished(db, vector, title),
    nearestSubmissions(db, vector, title, exceptId),
    exactTitleMatches(db, title, exceptId),
  ])
  return { ranked: [...exact, ...published, ...submissions], candidates: [], lexical: [] }
}

export async function lexicalNeighbourHits(db, search, rawQuery) {
  if (!rawQuery || String(rawQuery).trim().length < 3) return []
  const hits = await search(db, rawQuery, 5)
  if (!hits.length) return []
  const slugs = hits.map((hit) => hit.slug)
  let types = new Map()
  if (await tableExists(db, 'ideas')) {
    const { rows } = await db.query(`SELECT slug, type FROM ideas WHERE slug = ANY($1)`, [slugs])
    types = new Map(rows.map((row) => [row.slug, row.type]))
  }
  return hits.map((hit) => ({
    slug: hit.slug,
    title: hit.title,
    kind: types.get(hit.slug) === 'user_submitted' ? 'new-ideas' : 'published',
  }))
}

export function embeddingHash(title, description) {
  const embedText = submissionEmbeddingText({ title, description })
  return contentHash({ model: EMBEDDING_MODEL, kind: 'submission', title, embedText })
}

export async function upsertSubmissionEmbedding(db, { submissionId, hash, vector, model = EMBEDDING_MODEL }) {
  await db.query(
    `INSERT INTO submission_embeddings (submission_id, model, content_hash, embedding)
     VALUES ($1, $2, $3, $4::vector)
     ON CONFLICT (submission_id) DO UPDATE SET
       model = EXCLUDED.model,
       content_hash = EXCLUDED.content_hash,
       embedding = EXCLUDED.embedding,
       created_at = now()`,
    [submissionId, model, hash, vectorLiteral(vector)],
  )
}

export async function deleteUnpublishedSubmissionEmbeddings(db, userId) {
  if (!(await tableExists(db, 'submission_embeddings'))) return 0
  const result = await db.query(
    `DELETE FROM submission_embeddings WHERE submission_id IN (
       SELECT id FROM submissions WHERE submitter_id = $1 AND moderation_status IS DISTINCT FROM 'published'
     )`,
    [userId],
  )
  return result.rowCount || 0
}

export function asMatches(value) {
  let list = value
  if (typeof value === 'string') {
    try { list = JSON.parse(value) } catch { return [] }
  }
  if (!Array.isArray(list)) return []
  return list.filter((row) => row && (row.slug || row.id))
}

export async function loadMatchTitles(db, matches) {
  const titles = new Map()
  const slugs = [...new Set((matches || []).map((row) => row.slug).filter(Boolean))]
  const ids = [...new Set((matches || []).filter((row) => row.kind === 'submission' && row.id).map((row) => Number(row.id)).filter((id) => Number.isInteger(id)))]
  if (slugs.length && await tableExists(db, 'ideas')) {
    const { rows } = await db.query(`SELECT slug, title FROM ideas WHERE slug = ANY($1)`, [slugs])
    for (const row of rows) titles.set(`idea:${row.slug}`, row.title)
  }
  if (ids.length && await tableExists(db, 'submissions')) {
    const { rows } = await db.query(`SELECT id, title FROM submissions WHERE id = ANY($1)`, [ids])
    for (const row of rows) titles.set(`submission:${row.id}`, row.title)
  }
  return titles
}

export { LIKELY_DUPLICATE_DISTANCE, SHOW_MAX_DISTANCE }
