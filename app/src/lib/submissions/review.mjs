/**
 * One review of a submission.
 * The member's title and description are returned unchanged, apart from the
 * existing length limits. There is no score. The status is always pending.
 * Nothing here publishes or rejects. The Azure seam refuses and sends no text.
 */
import { MEMBER_FIELDS, SCREEN_VERSION } from './constants.mjs'
import { screenText } from './screen.mjs'
import { lexicalHits, mergeClosest, rankCandidates, storedMatches, suggestCategoryByVector, suggestCategoryByWords } from './nearest.mjs'
import { clipField, submissionEmbeddingText, titlesLikelyDuplicate } from './text.mjs'
import { contentHash } from '../embeddings/hash.mjs'
import { EMBEDDING_MODEL } from '../embeddings/constants.mjs'

export function resolveAssistProvider(env = process.env) {
  const want = String(env.SUBMISSIONS_ASSIST_PROVIDER || 'mock').trim().toLowerCase()
  if (want !== 'azure') return 'mock'
  if (String(env.PORTFOLIO_MODE) === 'true' && String(env.SUBMISSIONS_ASSIST_ALLOW_LIVE) !== 'true') return 'mock'
  return 'azure'
}

/** Future live model. It does not receive the submission, and it does not use the network. */
export async function assistAzure() {
  const err = new Error('Azure submission assist is off. Local checks are used, and no submission text is sent.')
  err.code = 'assist_off'
  throw err
}

export function flagsFrom({ rules, likelyDuplicate }) {
  const flags = []
  if (rules.missingSummary) flags.push('missing_summary')
  if (rules.missingProblem) flags.push('missing_problem')
  if (rules.spam) flags.push('spam')
  if (rules.personalData) flags.push('personal_data')
  if (rules.harmful) flags.push('harmful')
  if (rules.injection) flags.push('prompt_injection')
  if (likelyDuplicate) flags.push('likely_duplicate')
  return [...new Set(flags)].sort()
}

export function publicView({ closest, missing, suggestedCategory, personalData }) {
  const shown = (closest || [])
    .filter((hit) => hit.kind === 'published' || hit.kind === 'new-ideas')
    .slice(0, 5)
    .map((hit) => ({
      slug: hit.slug,
      title: hit.title,
      kind: hit.kind,
      likelyDuplicate: !!hit.likelyDuplicate,
    }))
  return {
    closest: shown,
    likelyDuplicate: shown.some((hit) => hit.likelyDuplicate),
    missing: missing || [],
    suggestedCategory: suggestedCategory ? { slug: suggestedCategory.slug, name: suggestedCategory.name } : null,
    personalData: !!personalData,
  }
}

/**
 * Keep only the fields a member may set, then add the server's notes.
 * A client-supplied status, flag list, score or vector is dropped.
 */
export function applyReviewToData(data, review) {
  const next = {}
  for (const key of MEMBER_FIELDS) {
    if (data && data[key] !== undefined) next[key] = data[key]
  }
  const flags = review?.flags || []
  next.moderationStatus = 'pending'
  next.screenFlags = flags.length ? [...flags].sort().join(',') : null
  next.suggestedCategorySlug = review?.suggestedCategory?.slug || null
  next.duplicateMatches = Array.isArray(review?.duplicateMatches) ? review.duplicateMatches : []
  next.screenVersion = SCREEN_VERSION
  next.embeddingStored = false
  return next
}

function sameKey(row, hit) {
  if (hit.kind === 'submission') return row.kind === 'submission' && Number(row.id) === Number(hit.id)
  return row.slug && row.slug === hit.slug
}

function exactTitleHits(title, candidates, already) {
  const out = []
  for (const hit of candidates || []) {
    if (!hit?.title || !titlesLikelyDuplicate(title, hit.title)) continue
    if ((already || []).some((row) => sameKey(row, hit))) continue
    out.push({
      kind: hit.kind,
      slug: hit.slug,
      id: hit.id,
      title: hit.kind === 'submission' ? undefined : hit.title,
      distance: 0,
      likelyDuplicate: true,
      lexical: false,
    })
  }
  return out
}

export async function reviewSubmission(input, deps = {}) {
  const title = clipField(input?.title, 120)
  const description = clipField(input?.description, 5000)
  const link = input?.link ? clipField(input.link, 2000) : ''
  const rules = screenText({ title, description, link })
  const embedText = submissionEmbeddingText({ title, description })
  const hash = contentHash({ model: EMBEDDING_MODEL, kind: 'submission', title, embedText })

  let vector = null
  if (embedText && typeof deps.embed === 'function') {
    try {
      const rows = await deps.embed([embedText])
      if (Array.isArray(rows?.[0]) && rows[0].length) vector = rows[0]
    } catch {
      vector = null
    }
  }

  let candidates = []
  let lexical = []
  let preRanked = []
  if (typeof deps.neighbours === 'function') {
    try {
      const found = await deps.neighbours({ vector, title, description, embedText })
      candidates = found?.candidates || []
      lexical = lexicalHits(title, found?.lexical || [])
      preRanked = found?.ranked || []
    } catch {
      candidates = []
      lexical = []
      preRanked = []
    }
  }

  const vectorHits = vector ? rankCandidates(vector, candidates, { title, limit: 20 }) : []
  const closest = mergeClosest(
    [...exactTitleHits(title, candidates, vectorHits), ...vectorHits, ...preRanked],
    lexical,
    8,
  )
  const likelyDuplicate = closest.some((hit) => hit.likelyDuplicate)

  // A category is a help for a real idea. Skip it when the title is not a one-line
  // summary yet, and when the text is already marked as spam, harm or an instruction.
  const maySuggest = !rules.missingSummary && !rules.spam && !rules.harmful && !rules.injection
  let suggestedCategory = null
  if (maySuggest && vector && deps.categoryVectors) {
    try {
      suggestedCategory = suggestCategoryByVector(vector, deps.categoryVectors)
    } catch {
      suggestedCategory = null
    }
  } else if (maySuggest && !vector) {
    suggestedCategory = suggestCategoryByWords(`${title}\n${description}`)
  }

  const missing = [
    ...(rules.missingSummary ? ['summary'] : []),
    ...(rules.missingProblem ? ['problem'] : []),
  ]
  const flags = flagsFrom({ rules, likelyDuplicate })
  const duplicateMatches = storedMatches(closest)

  return {
    title,
    description,
    link,
    flags,
    missing,
    suggestedCategory,
    duplicateMatches,
    closest,
    moderationStatus: 'pending',
    autoPublish: false,
    autoReject: false,
    embedding: vector,
    hash,
    model: EMBEDDING_MODEL,
    screenVersion: SCREEN_VERSION,
    publicView: publicView({
      closest,
      missing,
      suggestedCategory,
      personalData: rules.personalData,
    }),
  }
}

/** Asks for Azure only when the switch says so, and that path refuses before any text is read. */
export async function runAssist(input, env = process.env, deps = {}) {
  if (resolveAssistProvider(env) === 'azure') await assistAzure()
  return reviewSubmission(input, deps)
}
