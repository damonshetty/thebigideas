/**
 * Retrieval for Ask the sources.
 * The objects returned are stored passages. quote is copied from the research file.
 * This function does not write a sentence and it does not call a chat model.
 * ask() is unchanged: it still shows a quotation only when that quotation is the stored one.
 */
import { allPassages, corpusRecords, tokens } from './passages.mjs'
import { SITE_VECTOR_MAX_DISTANCE } from '../embeddings/constants.mjs'
import { embedWithProvider } from '../embeddings/provider.mjs'
import { hasEmbeddings, keywordIds, vectorIds } from '../embeddings/rank.mjs'
import { rrf } from '../embeddings/rrf.mjs'

function tokenRank(question, passages) {
  const q = tokens(question)
  if (!q.length) return []
  return passages
    .map((passage) => {
      const bag = new Set(tokens(`${passage.title} ${passage.quote} ${passage.whatItSupports}`))
      let score = 0
      for (const word of q) if (bag.has(word)) score++
      return { passage, score }
    })
    .filter((row) => row.score > 0)
    .sort((a, b) => b.score - a.score || a.passage.index - b.passage.index)
    .map((row) => row.passage)
}

/**
 * @param {string} question
 * @param {{ db?: { query: Function }, recordsDir?: string | null, extraRecords?: object[], limit?: number, env?: Record<string, string | undefined> }} [opts]
 */
export async function retrievePassages(question, opts = {}) {
  const limit = Math.min(20, Math.max(1, Number(opts.limit) || 8))
  const stored = allPassages(corpusRecords(opts)).filter((passage) => !passage.untrusted)
  const byId = new Map(stored.map((passage) => [passage.id, passage]))
  const lexical = tokenRank(question, stored)
  let orderedIds = lexical.map((passage) => passage.id)

  if (opts.db) {
    try {
      if (await hasEmbeddings(opts.db, 'passage')) {
        const [vector] = await embedWithProvider([String(question ?? '')], opts.env || process.env)
        const keyword = await keywordIds(opts.db, question, { kind: 'passage', limit: 20 })
        const vectorHits = vector
          ? await vectorIds(opts.db, vector, { kind: 'passage', limit: 20, distanceCutoff: SITE_VECTOR_MAX_DISTANCE })
          : []
        const fused = rrf([keyword, vectorHits, orderedIds]).map((row) => row.id)
        if (fused.length) orderedIds = fused
      }
    } catch {
      // A missing model or a missing table leaves the word match in place.
    }
  }

  const out = []
  for (const id of orderedIds) {
    const passage = byId.get(id)
    if (!passage) continue
    out.push(passage)
    if (out.length >= limit) break
  }
  return out
}
