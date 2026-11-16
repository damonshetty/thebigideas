/** "Try your own weights" explorer. Pure, unit-tested, and runs in the browser. Scoring and ordering come from lib/scoring (shared with the official ranking). */
import { normaliseWeights, rankBy, type Criterion, type Sub } from './scoring'
export type ExploreIdea = { id: string; slug: string; title: string; subs: Sub[]; draft?: boolean }
export type CriterionInfo = { key: string; label: string; weight: number }
export type ExploreRow = { idea: ExploreIdea; rank: number; officialRank: number; delta: number; low: number; high: number; missing: string[]; reason: string | null }
export const explorerOn = (env: Record<string, string | undefined> = process.env) => env.TBI_WEIGHT_EXPLORER === 'on' || env.TBI_WEIGHT_EXPLORER === 'draft'
/** Draft research data is for local testing only, and never in portfolio mode. */
export const explorerDraft = (env: Record<string, string | undefined> = process.env) => env.TBI_WEIGHT_EXPLORER === 'draft' && env.PORTFOLIO_MODE !== 'true'
export function parseWeights(param: string | null | undefined, criteria: CriterionInfo[]): Criterion[] | null {
  if (!param) return null
  const m = new Map(param.split(',').map((p) => p.split(':')).filter((p) => p.length === 2).map(([k, v]) => [k.trim(), Number(v)] as const))
  if (!criteria.every((c) => m.has(c.key) && Number.isFinite(m.get(c.key)) && m.get(c.key)! >= 0 && m.get(c.key)! <= 100)) return null
  return criteria.map((c) => ({ key: c.key, weight: m.get(c.key)! }))
}
export const formatWeights = (w: Criterion[]) => w.map((c) => `${c.key}:${c.weight}`).join(',')
const val = (i: ExploreIdea, k: string) => { const v = i.subs.find((s) => s.key === k)?.value; return v == null || Number.isNaN(v) ? null : v }
const places = (n: number) => `${n} place${n === 1 ? '' : 's'}`
/** Plain-English reason for one idea's move, from its own values against the list average, per weight change. */
export function reasonFor(i: ExploreIdea, delta: number, all: ExploreIdea[], official: Criterion[], mine: Criterion[], labels: Record<string, string>): string | null {
  if (!delta) return null
  let best: { k: string; e: number; mean: number } | null = null
  for (const o of official) {
    const dw = (mine.find((m) => m.key === o.key)?.weight ?? 0) - o.weight
    if (!dw) continue
    const mean = all.reduce((s, x) => s + (val(x, o.key) ?? 0), 0) / (all.length || 1)
    const e = dw * ((val(i, o.key) ?? 0) - mean)
    if ((delta > 0 ? e > 0 : e < 0) && (!best || Math.abs(e) > Math.abs(best.e))) best = { k: o.key, e, mean }
  }
  const head = `${delta > 0 ? 'Up' : 'Down'} ${places(Math.abs(delta))}`
  if (!best) return `${head} because other ideas moved around it.`
  const dw = (mine.find((m) => m.key === best!.k)?.weight ?? 0) - official.find((o) => o.key === best!.k)!.weight
  const L = labels[best.k] ?? best.k, v = val(i, best.k)
  const why = v == null ? `it has no sourced data on ${L}, which counts as 0 at the low end` : `it scores ${dw > 0 === delta > 0 ? 'high' : 'low'} on ${L} (${v}, against an average of ${Math.round(best.mean)} here)`
  return `${head} because you weighted ${L} ${dw > 0 ? 'higher' : 'lower'}, and ${why}.`
}
/** Official order (method weights) against the visitor's order. `ideas` should be in the official ranking's order so ties match it. */
export function explore(ideas: ExploreIdea[], criteria: CriterionInfo[], raw: Criterion[]) {
  const official = criteria.map((c) => ({ key: c.key, weight: c.weight }))
  const mine = normaliseWeights(raw) ?? official
  const labels = Object.fromEntries(criteria.map((c) => [c.key, c.label]))
  const off = rankBy(ideas, official), offRank = new Map(off.map((r, n) => [r.item.id, n + 1]))
  const rows: ExploreRow[] = rankBy(off.map((r) => r.item), mine).map((r, n) => {
    const officialRank = offRank.get(r.item.id)!, delta = officialRank - (n + 1)
    return { idea: r.item, rank: n + 1, officialRank, delta, low: r.calc.low, high: r.calc.high, missing: r.calc.missing, reason: reasonFor(r.item, delta, ideas, official, mine, labels) }
  })
  const same = mine.every((m) => official.find((o) => o.key === m.key)?.weight === m.weight)
  return { rows, weights: mine, same, allZero: !normaliseWeights(raw) }
}
