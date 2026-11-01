/** Score vs crowd and People's rank movers. Pure, tested. Works only from stored scores and real ballots: nothing is estimated. */
import { peoplesScore, type Ballot } from './votes'
const DAY = 86400000
export type Ranked = { id: string; rank: number }
/** Ranks 1..n by a value (higher first); ties share the better rank. */
export function rankBy<T>(items: T[], id: (t: T) => string, value: (t: T) => number): Ranked[] {
  const s = [...items].sort((a, b) => value(b) - value(a))
  let prev: number | null = null, rank = 0
  return s.map((t, n) => { const v = value(t); if (v !== prev) { rank = n + 1; prev = v } return { id: id(t), rank } })
}
/** Ideas ranked much higher by evidence than by the crowd. Only ideas present in BOTH ranks; gap = crowd rank − score rank ≥ minGap. */
export function underrated(score: Ranked[], crowd: Ranked[], minGap = 3, n = 10) {
  // Re-rank BOTH lists within the ideas they share, so an idea is not "underrated" just because the other list has more ideas.
  const shared = new Set(score.map((r) => r.id).filter((id) => crowd.some((x) => x.id === id)))
  const rerank = (l: Ranked[]) => rankBy(l.filter((r) => shared.has(r.id)), (r) => r.id, (r) => -r.rank)
  const s = rerank(score), c = new Map(rerank(crowd).map((r) => [r.id, r.rank]))
  return s.map((r) => ({ id: r.id, scoreRank: r.rank, crowdRank: c.get(r.id)!, gap: c.get(r.id)! - r.rank }))
    .filter((r) => r.gap >= minGap).sort((a, b) => b.gap - a.gap || a.scoreRank - b.scoreRank).slice(0, n)
}
/** People's rank as it stood `days` ago vs now, using only ballots cast by then. Only ideas shown (enough ballots) at BOTH times. */
export function movers(ballots: Map<string, Ballot[]>, o: { halfLifeDays: number; minBallots: number }, now = Date.now(), days = 30, n = 10) {
  const then = now - days * DAY
  const at = (t: number) => [...ballots].map(([id, b]) => ({ id, p: peoplesScore(b.filter((x) => new Date(x.createdAt).getTime() <= t), o, t) })).filter((x) => x.p.shown)
  const r0 = new Map(rankBy(at(then), (x) => x.id, (x) => x.p.weighted).map((r) => [r.id, r.rank]))
  const r1 = rankBy(at(now), (x) => x.id, (x) => x.p.weighted)
  return r1.filter((r) => r0.has(r.id)).map((r) => ({ id: r.id, was: r0.get(r.id)!, now: r.rank, change: r0.get(r.id)! - r.rank }))
    .filter((r) => r.change !== 0).sort((a, b) => Math.abs(b.change) - Math.abs(a.change) || a.now - b.now).slice(0, n)
}
