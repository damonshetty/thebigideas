/** Big Ideas Score engine. Pure, tested. Missing data is never guessed: it widens the uncertainty range. */
export type Criterion = { key: string; weight: number }
export type Sub = { key: string; value?: number | null }
export function computeScore(criteria: Criterion[], subs: Sub[]) {
  const totalW = criteria.reduce((s, c) => s + c.weight, 0)
  if (totalW !== 100) throw new Error(`weights must total 100, got ${totalW}`)
  let known = 0, missingW = 0
  const missing: string[] = []
  for (const c of criteria) {
    const v = subs.find((s) => s.key === c.key)?.value
    if (v == null || Number.isNaN(v)) { missingW += c.weight; missing.push(c.key); continue }
    if (v < 0 || v > 100) throw new Error(`sub-score ${c.key} out of range`)
    known += (v * c.weight) / 100
  }
  // Range: missing criteria could be anywhere from 0 to 100
  const low = Math.round(known * 10) / 10
  const high = Math.round((known + missingW) * 10) / 10
  const total = missing.length ? null : low
  return { total, low, high, missing, coverage: (100 - missingW) / 100 }
}
/** Ranking order used by the Big Ideas Score ranking and the weight explorer: best lower bound first (missing data counts 0 at the low end). Stable, so ties keep their input order. */
export const compareByLow = (a: { low: number }, b: { low: number }) => b.low - a.low
/** Turn any non-negative slider weights into whole-number weights that total 100 (largest remainder). Null when every weight is 0. */
export function normaliseWeights(raw: Criterion[]): Criterion[] | null {
  const clean = raw.map((c) => ({ key: c.key, weight: Math.max(0, Number.isFinite(c.weight) ? c.weight : 0) }))
  const sum = clean.reduce((s, c) => s + c.weight, 0)
  if (sum <= 0) return null
  const exact = clean.map((c) => (c.weight * 100) / sum)
  const out = exact.map((x, i) => ({ key: clean[i].key, weight: Math.floor(x) }))
  let left = 100 - out.reduce((s, c) => s + c.weight, 0)
  exact.map((x, i) => ({ i, r: x - Math.floor(x) })).sort((a, b) => b.r - a.r || a.i - b.i).forEach(({ i }) => { if (left > 0) { out[i].weight++; left-- } })
  return out
}
/** Score and order ideas with the given weights, using computeScore and compareByLow (the same code as the official ranking). */
export function rankBy<T extends { subs: Sub[] }>(items: T[], criteria: Criterion[]) {
  return items.map((i) => ({ item: i, calc: computeScore(criteria, i.subs) })).sort((a, b) => compareByLow(a.calc, b.calc))
}
