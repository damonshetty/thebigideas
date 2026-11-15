/** "How this ranking works" box: pure text builder, so every value comes from the caller's real data and is unit-tested. */
export type HowKind = 'score' | 'peoples' | 'idea'
export type HowInput = {
  kind: HowKind
  method: { version: string; status: string } | null
  confirmedFacts: number
  /** ISO dates of real events (fact confirmations, score computations, ballots); null/undefined are ignored. */
  dates: (string | Date | null | undefined)[]
  ballots?: number
  minBallots: number
  votingOff: boolean
  /** Idea page only: whether this idea has a score. */
  scored?: boolean
  /** Idea page only: an EXAMPLE idea, whose fixture facts are not counted. */
  example?: boolean
}
/** Facts the box may count: confirmed impact facts on real ideas. EXAMPLE fixtures and downsides are never counted. */
export type HowFactRow = { kind?: string | null; confirmedAt?: string | Date | null; isExample?: boolean | null }
export function countHowFacts(rows: HowFactRow[]) {
  const ok = rows.filter((r) => !r.isExample && (r.kind ?? 'impact') !== 'downside')
  return { n: ok.length, last: latestDate(ok.map((r) => r.confirmedAt ?? null))?.toISOString() ?? null }
}
export const NO_ADS = 'No ads and no paid placements. Nobody can pay to move an idea up or down.'
const BASIS: Record<HowKind, string> = {
  score: 'latest confirmed impact fact or score on this list',
  peoples: 'latest ballot on this list',
  idea: 'latest confirmed impact fact, score or ballot on this idea',
}
export function latestDate(dates: HowInput['dates']): Date | null {
  const t = dates.map((d) => (d ? new Date(d).getTime() : NaN)).filter((n) => Number.isFinite(n))
  return t.length ? new Date(Math.max(...t)) : null
}
export const ukDate = (d: Date) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/London' })
const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString('en-GB')} ${n === 1 ? one : many}`
export function howItWorks(d: HowInput) {
  const last = latestDate(d.dates)
  const where = d.kind === 'idea' ? 'on this idea' : 'on this list'
  const facts = d.example ? 'This is an EXAMPLE idea: its facts are layout fixtures and are not counted.'
    : d.confirmedFacts > 0 ? `${plural(d.confirmedFacts, 'confirmed, sourced impact fact')} ${where}. Downsides are listed separately and never scored.` : `No confirmed impact facts ${where} yet.`
  const updated = last ? `Last updated ${ukDate(last)} (${BASIS[d.kind]}).` : `Not updated yet: there is no ${BASIS[d.kind].replace(/^latest /, '')} yet.`
  let ballots: string | null = null
  if (d.kind !== 'score') {
    const n = d.ballots ?? 0
    const count = `${plural(n, 'ballot')} ${where}.`
    const rule = `An idea’s People’s rank shows once it has ${d.minBallots} ballots.`
    ballots = d.votingOff ? `${count} Voting is turned off in portfolio mode.` : d.kind === 'idea' && n < d.minBallots ? `${count} ${rule}` : d.kind === 'peoples' ? `${count} ${rule}` : count
  }
  const scoreNote = d.kind === 'peoples' ? 'This is opinion. Votes never change the Big Ideas Score.' : 'Votes never change the Big Ideas Score.'
  const methodLead = d.kind === 'peoples' ? 'The separate Big Ideas Score uses' : d.kind === 'idea' && !d.scored ? 'Not scored yet. It would be scored with' : d.kind === 'score' ? 'Method in use:' : 'Scored with'
  const heading = d.kind === 'idea' ? 'How this idea is scored' : 'How this ranking works'
  return { heading, method: d.method, methodLead, facts, updated, ballots, scoreNote, ads: NO_ADS }
}
