import { RRF_K } from './constants.mjs'

/**
 * Reciprocal rank fusion. A document at rank r (1-based) on a list scores 1/(k+r).
 * Scores are added across lists. A list that never mentions a document adds nothing,
 * so a pure keyword hit and a pure meaning hit can both survive.
 * @param {string[][]} lists
 * @param {number} [k]
 * @returns {{id: string, score: number}[]}
 */
export function rrf(lists, k = RRF_K) {
  const scores = new Map()
  for (const list of lists || []) {
    const seen = new Set()
    list.forEach((id, index) => {
      if (!id || seen.has(id)) return
      seen.add(id)
      scores.set(id, (scores.get(id) || 0) + 1 / (k + index + 1))
    })
  }
  return [...scores.entries()]
    .map(([id, score]) => ({ id, score }))
    .sort((a, b) => b.score - a.score || a.id.localeCompare(b.id))
}
