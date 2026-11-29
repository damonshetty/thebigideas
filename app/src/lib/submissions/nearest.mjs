import { CATEGORY_MARGIN, CATEGORY_MAX_DISTANCE, LIKELY_DUPLICATE_DISTANCE, PUBLIC_CLOSEST, SHOW_MAX_DISTANCE, STORED_DUPLICATE_LIMIT } from './constants.mjs'
import { CATEGORY_PROTOTYPES } from './categories.mjs'
import { roundDistance, titlesLikelyDuplicate } from './text.mjs'

export function cosineDistance(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length || a.length === 0) {
    throw new Error('vectors must be the same non-zero length')
  }
  let dot = 0
  let na = 0
  let nb = 0
  for (let i = 0; i < a.length; i++) {
    const x = a[i]
    const y = b[i]
    if (typeof x !== 'number' || typeof y !== 'number' || !Number.isFinite(x) || !Number.isFinite(y)) {
      throw new Error('vector contains a non-number')
    }
    dot += x * y
    na += x * x
    nb += y * y
  }
  if (na === 0 || nb === 0) return 1
  const sim = Math.max(-1, Math.min(1, dot / (Math.sqrt(na) * Math.sqrt(nb))))
  return 1 - sim
}

export function hitKey(hit) {
  if (hit?.kind === 'submission') return `submission:${hit.id}`
  return `idea:${hit?.slug || ''}`
}

function withoutVector(hit, distance, likelyDuplicate) {
  return {
    kind: hit.kind,
    slug: hit.slug,
    id: hit.id,
    title: hit.kind === 'submission' ? undefined : hit.title,
    distance: roundDistance(distance),
    likelyDuplicate: !!likelyDuplicate,
    lexical: !!hit.lexical,
  }
}

/**
 * Nearest existing ideas. `candidates` may include published ideas, New Ideas,
 * and other submissions (kind: 'submission'). The vector is never copied out.
 */
export function rankCandidates(vector, candidates, opts = {}) {
  const showMax = opts.showMax ?? SHOW_MAX_DISTANCE
  const dupMax = opts.duplicateMax ?? LIKELY_DUPLICATE_DISTANCE
  const limit = opts.limit ?? PUBLIC_CLOSEST
  const ranked = []
  for (const hit of candidates || []) {
    if (!hit?.vector) continue
    let distance
    try {
      distance = cosineDistance(vector, hit.vector)
    } catch {
      continue
    }
    const titleMatch = hit.kind !== 'submission' && titlesLikelyDuplicate(opts.title, hit.title)
    const submissionTitleMatch = hit.kind === 'submission' && titlesLikelyDuplicate(opts.title, hit.title)
    const likely = distance <= dupMax || titleMatch || submissionTitleMatch
    if (distance > showMax && !likely) continue
    ranked.push(withoutVector(hit, distance, likely))
  }
  ranked.sort((a, b) => (a.distance ?? 1) - (b.distance ?? 1) || hitKey(a).localeCompare(hitKey(b)))
  return ranked.slice(0, limit)
}

export function lexicalHits(title, hits) {
  return (hits || []).filter((hit) => hit?.slug).map((hit) => ({
    kind: hit.kind === 'new-ideas' || hit.kind === 'user_submitted' ? 'new-ideas' : (hit.kind || 'published'),
    slug: hit.slug,
    title: hit.title,
    distance: undefined,
    likelyDuplicate: titlesLikelyDuplicate(title, hit.title),
    lexical: true,
  }))
}

/** Vector matches first. A spelling match is kept when the meaning list did not already include it. */
export function mergeClosest(vectorHits, lexical, limit = PUBLIC_CLOSEST) {
  const by = new Map()
  for (const hit of vectorHits || []) by.set(hitKey(hit), { ...hit })
  for (const hit of lexical || []) {
    const key = hitKey(hit)
    const prev = by.get(key)
    if (prev) {
      if (hit.likelyDuplicate) prev.likelyDuplicate = true
      continue
    }
    by.set(key, { ...hit })
  }
  return [...by.values()]
    .sort((a, b) => Number(b.likelyDuplicate) - Number(a.likelyDuplicate)
      || (a.distance ?? 2) - (b.distance ?? 2)
      || hitKey(a).localeCompare(hitKey(b)))
    .slice(0, limit)
}

export function suggestCategoryByVector(vector, prototypeVectors, opts = {}) {
  const maxDistance = opts.maxDistance ?? CATEGORY_MAX_DISTANCE
  const margin = opts.margin ?? CATEGORY_MARGIN
  if (!vector || !prototypeVectors || prototypeVectors.length !== CATEGORY_PROTOTYPES.length) return null
  const ranked = CATEGORY_PROTOTYPES.map((item, index) => ({
    slug: item.slug,
    name: item.name,
    distance: cosineDistance(vector, prototypeVectors[index]),
  })).sort((a, b) => a.distance - b.distance || a.slug.localeCompare(b.slug))
  const best = ranked[0]
  const second = ranked[1]
  if (!best || best.distance > maxDistance) return null
  if (second && best.distance + margin > second.distance) return null
  return { slug: best.slug, name: best.name, distance: roundDistance(best.distance) }
}

const WORD = /[a-z]{5,}/g

function wordsOf(text) {
  return new Set(String(text || '').toLowerCase().match(WORD) || [])
}

/** Used only when the local model did not run. Two shared words, or no suggestion. */
export function suggestCategoryByWords(text) {
  const words = wordsOf(text)
  let best = null
  let bestScore = 0
  let tied = false
  for (const item of CATEGORY_PROTOTYPES) {
    let score = 0
    for (const word of wordsOf(item.text)) if (words.has(word)) score += 1
    if (score > bestScore) {
      best = item
      bestScore = score
      tied = false
    } else if (score === bestScore && score > 0) tied = true
  }
  if (!best || bestScore < 2 || tied) return null
  return { slug: best.slug, name: best.name }
}

/** Staff record: ids and slugs only. No title, no other member's words, no vector. */
export function toStoredMatch(hit) {
  if (!hit?.likelyDuplicate) return null
  const row = { kind: hit.kind === 'new-ideas' ? 'new-ideas' : hit.kind === 'submission' ? 'submission' : 'published' }
  if (typeof hit.distance === 'number') row.distance = roundDistance(hit.distance)
  if (row.kind === 'submission') {
    const id = Number(hit.id)
    if (!Number.isInteger(id)) return null
    row.id = id
    return row
  }
  if (!hit.slug) return null
  row.slug = String(hit.slug)
  return row
}

export function storedMatches(hits, limit = STORED_DUPLICATE_LIMIT) {
  const out = []
  const seen = new Set()
  for (const hit of hits || []) {
    const row = toStoredMatch(hit)
    if (!row) continue
    const key = row.kind === 'submission' ? `submission:${row.id}` : `idea:${row.slug}`
    if (seen.has(key)) continue
    seen.add(key)
    out.push(row)
    if (out.length >= limit) break
  }
  return out
}
