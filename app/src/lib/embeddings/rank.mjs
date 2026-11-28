import { EMBEDDING_DIMS, EMBEDDING_MODEL, RANK_LIST } from './constants.mjs'
import { ftsQuery } from './documents.mjs'

/**
 * Keep this SQL in step with portfolioIdeaSql in src/lib/portfolio.ts.
 * A test compares the two strings.
 */
export function portfolioFilterSql(alias = 'i') {
  if (!/^[a-z]+$/.test(alias)) throw new Error('bad SQL alias')
  return `${alias}.is_example IS NOT TRUE AND EXISTS (SELECT 1 FROM facts pf WHERE pf.idea_id = ${alias}.id AND pf.status = 'confirmed' AND pf.source_type IN ('official','primary','secondary'))`
}

export function vectorLiteral(vec) {
  if (!Array.isArray(vec) || vec.length !== EMBEDDING_DIMS) {
    throw new Error(`expected ${EMBEDDING_DIMS} numbers`)
  }
  const parts = vec.map((n) => {
    if (typeof n !== 'number' || !Number.isFinite(n)) throw new Error('vector contains a non-number')
    return String(n)
  })
  return `[${parts.join(',')}]`
}

function scope(opts) {
  const model = opts.model || EMBEDDING_MODEL
  const limit = opts.limit || RANK_LIST
  const kind = opts.kind === 'passage' ? 'passage' : 'idea'
  const idCol = kind === 'passage' ? 'e.doc_id' : 'e.slug'
  if (opts.publishedOnly && kind === 'idea') {
    const extraPortfolio = opts.portfolio ? ` AND ${portfolioFilterSql('i')}` : ''
    return {
      model,
      limit,
      kind,
      idCol,
      join: 'JOIN ideas i ON i.slug = e.slug',
      extra: `AND i.status = 'published'${extraPortfolio}`,
    }
  }
  return { model, limit, kind, idCol, join: '', extra: '' }
}

export async function keywordIds(db, rawQuery, opts = {}) {
  const q = ftsQuery(rawQuery)
  if (!q) return []
  const s = scope(opts)
  const { rows } = await db.query(
    `SELECT ${s.idCol} AS id
     FROM search_embeddings e
     ${s.join}
     WHERE e.kind = $1
       AND e.model = $2
       AND e.search_vector @@ plainto_tsquery('english', $3)
       ${s.extra}
     ORDER BY ts_rank_cd(e.search_vector, plainto_tsquery('english', $3)) DESC, ${s.idCol}
     LIMIT $4`,
    [s.kind, s.model, q, s.limit],
  )
  return rows.map((row) => row.id)
}

/**
 * Nearest vectors. Pass distanceCutoff (cosine distance) to drop weak matches.
 * Leave it unset to rank the whole slice, which is what the retrieval eval does.
 */
export async function vectorIds(db, vector, opts = {}) {
  const s = scope(opts)
  const literal = vectorLiteral(vector)
  const useCutoff = opts.distanceCutoff != null
  const { rows } = await db.query(
    `SELECT ${s.idCol} AS id
     FROM search_embeddings e
     ${s.join}
     WHERE e.kind = $1
       AND e.model = $2
       ${s.extra}
       AND ($3::boolean = false OR (e.embedding <=> $4::vector) <= $5)
     ORDER BY e.embedding <=> $4::vector, ${s.idCol}
     LIMIT $6`,
    [s.kind, s.model, useCutoff, literal, opts.distanceCutoff ?? 2, s.limit],
  )
  return rows.map((row) => row.id)
}

export async function hasEmbeddings(db, kind, model = EMBEDDING_MODEL) {
  const reg = await db.query(`SELECT to_regclass('public.search_embeddings') AS name`)
  if (!reg.rows[0]?.name) return false
  const { rows } = await db.query(
    `SELECT 1 FROM search_embeddings WHERE kind = $1 AND model = $2 LIMIT 1`,
    [kind, model],
  )
  return rows.length > 0
}
