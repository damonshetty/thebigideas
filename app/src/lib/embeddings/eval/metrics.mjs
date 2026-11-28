/**
 * Retrieval scores for the labelled search set.
 * precision@k divides by how many ideas were actually shown, up to k.
 * A single right idea and nothing else scores 1. An empty page scores 0.
 * recall@k divides by how many ideas were labelled relevant.
 * MRR is 1 when the first result is relevant, 1/2 when the second is, and 0 when none are.
 */

export function precisionAt(ranked, relevant, k) {
  const top = (ranked || []).slice(0, k)
  if (!top.length) return 0
  const want = new Set(relevant || [])
  const hit = top.filter((id) => want.has(id)).length
  return hit / top.length
}

export function recallAt(ranked, relevant, k) {
  const want = relevant || []
  if (!want.length) return 0
  const top = new Set((ranked || []).slice(0, k))
  const hit = want.filter((id) => top.has(id)).length
  return hit / want.length
}

export function reciprocalRank(ranked, relevant) {
  const want = new Set(relevant || [])
  const index = (ranked || []).findIndex((id) => want.has(id))
  return index < 0 ? 0 : 1 / (index + 1)
}

/** Share of hard-negative queries that returned at least one idea. */
export function falseMatchRate(returnedCounts) {
  if (!returnedCounts.length) return 0
  const bad = returnedCounts.filter((n) => n > 0).length
  return bad / returnedCounts.length
}

export function mean(nums) {
  if (!nums.length) return 0
  return nums.reduce((sum, n) => sum + n, 0) / nums.length
}
