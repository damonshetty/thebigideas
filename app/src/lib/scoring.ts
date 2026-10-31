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
