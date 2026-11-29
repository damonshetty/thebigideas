import { embedLocal } from '../embeddings/model.mjs'
import { searchIdeas } from '../search'
import { prototypeTexts } from './categories.mjs'
import { lexicalNeighbourHits, loadNeighbours, upsertSubmissionEmbedding } from './db.mjs'
import { SCREEN_VERSION } from './constants.mjs'
import { applyReviewToData, reviewSubmission } from './review.mjs'

type Pool = { query(sql: string, args?: unknown[]): Promise<{ rows: any[] }> }

let categoryVectorPromise: Promise<number[][]> | undefined

async function categoryVectors() {
  if (!categoryVectorPromise) {
    categoryVectorPromise = embedLocal(prototypeTexts()).catch((err: unknown) => {
      categoryVectorPromise = undefined
      throw err
    })
  }
  return categoryVectorPromise
}

/** Local model only. The meaning-search Azure switch does not apply to member text. */
export async function submissionDeps(pool: Pool, exceptId?: number) {
  let vectors: number[][] | null = null
  try { vectors = await categoryVectors() } catch { vectors = null }
  return {
    embed: (texts: string[]) => embedLocal(texts),
    categoryVectors: vectors,
    neighbours: async ({ vector, title, description }: { vector: number[] | null; title: string; description: string }) => {
      const found = await loadNeighbours(pool, { vector, title, exceptId })
      let lexical: { slug: string; title: string; kind: string }[] = []
      try {
        lexical = await lexicalNeighbourHits(pool, searchIdeas, title || description)
      } catch {
        lexical = []
      }
      return { ...found, lexical }
    },
  }
}

/** Runs on every create. Forces pending. Drops anything the client tried to set on the check fields. */
export async function screenOnCreate({ data, operation, req }: any) {
  if (operation !== 'create' || !data) return data
  if (req?.context?.skipSubmissionScreen) return data
  const pool = req?.payload?.db?.pool as Pool | undefined
  let review = null
  if (pool?.query) {
    try {
      review = await reviewSubmission(
        { title: data.title, description: data.description, link: data.link },
        await submissionDeps(pool),
      )
    } catch {
      review = null
    }
  }
  if (review && req) {
    req.context = req.context || {}
    req.context.submissionCheck = {
      flags: review.flags,
      suggestedCategorySlug: review.suggestedCategory?.slug || null,
      duplicateMatches: review.duplicateMatches,
      embed: review.embedding ? { vector: review.embedding, hash: review.hash } : null,
    }
  }
  return applyReviewToData(data, review)
}

/**
 * Writes the moderator notes and the vector after the row exists.
 * overrideAccess so a member's field permissions cannot drop the notes.
 * A failure here does not reject the submission: it stays pending.
 */
export async function storeEmbeddingOnCreate({ doc, operation, req }: any) {
  if (operation !== 'create' || !doc?.id) return doc
  const check = req?.context?.submissionCheck
  if (!check) return doc
  const pool = req?.payload?.db?.pool as Pool | undefined
  let embeddingStored = false
  if (check.embed?.vector && pool?.query) {
    try {
      await upsertSubmissionEmbedding(pool, { submissionId: doc.id, hash: check.embed.hash, vector: check.embed.vector })
      embeddingStored = true
    } catch {
      embeddingStored = false
    }
  }
  try {
    await req.payload.update({
      collection: 'submissions',
      id: doc.id,
      data: {
        moderationStatus: 'pending',
        screenFlags: check.flags?.length ? [...check.flags].sort().join(',') : null,
        suggestedCategorySlug: check.suggestedCategorySlug,
        duplicateMatches: check.duplicateMatches || [],
        screenVersion: SCREEN_VERSION,
        embeddingStored,
      },
      overrideAccess: true,
      context: { skipSubmissionScreen: true },
      req,
    })
  } catch {
    // The idea stays in the queue for a person to read.
  }
  return doc
}
