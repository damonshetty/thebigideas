import { corpusRecords } from '../askSources/passages.mjs'
import { EMBEDDING_MODEL } from './constants.mjs'
import { buildIdeaDocs, buildPassageDocs, loadAliasMap } from './documents.mjs'
import { planSync } from './hash.mjs'
import { vectorLiteral } from './rank.mjs'
import { SEARCH_EMBEDDINGS_UP, applyStatements } from './schema.mjs'

const UPSERT = `INSERT INTO search_embeddings
  (kind, doc_id, slug, idea_id, title, body, content_hash, model, embedding)
  VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::vector)
  ON CONFLICT (kind, doc_id, model) DO UPDATE SET
    slug = EXCLUDED.slug,
    idea_id = EXCLUDED.idea_id,
    title = EXCLUDED.title,
    body = EXCLUDED.body,
    content_hash = EXCLUDED.content_hash,
    embedding = EXCLUDED.embedding,
    updated_at = now()`

export async function loadDbIdeas(db) {
  const reg = await db.query(`SELECT to_regclass('public.ideas') AS ideas, to_regclass('public.categories') AS categories`)
  if (!reg.rows[0]?.ideas) return []
  const withCategories = Boolean(reg.rows[0].categories)
  const categoryJoin = withCategories
    ? `LEFT JOIN ideas_rels r ON r.parent_id = i.id AND r.path = 'categories'
       LEFT JOIN categories c ON c.id = r.categories_id`
    : ''
  const categoryAgg = withCategories
    ? `COALESCE(array_agg(DISTINCT c.name) FILTER (WHERE c.name IS NOT NULL), '{}')`
    : `'{}'::text[]`
  const { rows } = await db.query(
    `SELECT i.id, i.slug, i.title, COALESCE(i.summary, '') AS summary,
       ${categoryAgg} AS categories,
       COALESCE(array_agg(DISTINCT a.name) FILTER (WHERE a.name IS NOT NULL), '{}') AS aliases
     FROM ideas i
     ${categoryJoin}
     LEFT JOIN ideas_aliases a ON a._parent_id = i.id
     GROUP BY i.id`,
  )
  return rows
}

async function withClient(db, fn) {
  if (typeof db.connect === 'function') {
    const client = await db.connect()
    try {
      return await fn(client)
    } finally {
      client.release()
    }
  }
  return fn(db)
}

async function syncKind(db, kind, docs, embed, model) {
  const existing = await db.query(
    `SELECT doc_id, content_hash FROM search_embeddings WHERE kind = $1 AND model = $2`,
    [kind, model],
  )
  const hashes = new Map(existing.rows.map((row) => [row.doc_id, row.content_hash]))
  const plan = planSync(hashes, docs)
  if (plan.todo.length) {
    const vectors = await embed(plan.todo.map((doc) => doc.embedText))
    if (vectors.length !== plan.todo.length) throw new Error('embedder returned the wrong number of vectors')
    await withClient(db, async (client) => {
      await client.query('BEGIN')
      try {
        for (let i = 0; i < plan.todo.length; i++) {
          const doc = plan.todo[i]
          await client.query(UPSERT, [
            kind,
            doc.docId,
            doc.slug,
            doc.ideaId,
            doc.title,
            doc.body,
            doc.hash,
            model,
            vectorLiteral(vectors[i]),
          ])
        }
        await client.query('COMMIT')
      } catch (err) {
        await client.query('ROLLBACK')
        throw err
      }
    })
  }
  const removed = await db.query(
    `DELETE FROM search_embeddings WHERE kind = $1 AND model = $2 AND NOT (doc_id = ANY($3::text[]))`,
    [kind, model, docs.map((doc) => doc.docId)],
  )
  return {
    seen: docs.length,
    embedded: plan.todo.length,
    unchanged: plan.unchanged,
    removed: removed.rowCount || 0,
  }
}

/**
 * Embed ideas and stored passages. Rows whose content hash is unchanged are left alone.
 * @param {{ query: Function, connect?: Function }} db
 * @param {{ embed: (texts: string[]) => Promise<number[][]>, recordsDir?: string, includePassages?: boolean, aliasFile?: string, model?: string }} opts
 */
export async function reindex(db, opts) {
  const model = opts.model || EMBEDDING_MODEL
  await applyStatements(db, SEARCH_EMBEDDINGS_UP)
  const records = corpusRecords({ recordsDir: opts.recordsDir })
  const aliasMap = loadAliasMap(opts.aliasFile)
  // The 22-question ranking stays on the research files. The labelled cutoff gate
  // turns this back on so published database rows are part of the catalogue.
  const dbIdeas = opts.useDbIdeas === false ? [] : await loadDbIdeas(db)
  const ideas = buildIdeaDocs({ records, aliasMap, dbIdeas, model })
  const ideaStats = await syncKind(db, 'idea', ideas, opts.embed, model)
  let passageStats = { seen: 0, embedded: 0, unchanged: 0, removed: 0 }
  if (opts.includePassages !== false) {
    const passages = buildPassageDocs(records, model)
    passageStats = await syncKind(db, 'passage', passages, opts.embed, model)
  }
  await db.query('ANALYZE search_embeddings')
  return { model, ideas: ideaStats, passages: passageStats }
}
