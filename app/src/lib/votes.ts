/** People's rank maths. Pure, tested. */
export type Ballot = { createdAt: string | Date; userCreatedAt?: string | Date }
const DAY = 86400000
export const voteWeight = (createdAt: string | Date, halfLifeDays: number, now = Date.now()) =>
  Math.pow(0.5, Math.max(0, now - new Date(createdAt).getTime()) / DAY / halfLifeDays)
export function peoplesScore(ballots: Ballot[], o: { halfLifeDays: number; minBallots: number }, now = Date.now()) {
  const weighted = Math.round(ballots.reduce((s, b) => s + voteWeight(b.createdAt, o.halfLifeDays, now), 0) * 100) / 100
  return { ballots: ballots.length, weighted, shown: ballots.length >= o.minBallots }
}
export function anomaly(ballots: Ballot[], o: { maxVotesPerHourPerIdea: number; maxNewAccountShare: number; newAccountDays: number; minSample: number }, now = Date.now()) {
  const reasons: string[] = []
  const lastHour = ballots.filter((b) => now - new Date(b.createdAt).getTime() < 3600000).length
  if (lastHour > o.maxVotesPerHourPerIdea) reasons.push(`${lastHour} votes in the last hour`)
  const recent = ballots.filter((b) => now - new Date(b.createdAt).getTime() < DAY)
  if (recent.length >= o.minSample) {
    const young = recent.filter((b) => b.userCreatedAt && new Date(b.createdAt).getTime() - new Date(b.userCreatedAt).getTime() < o.newAccountDays * DAY).length
    if (young / recent.length > o.maxNewAccountShare) reasons.push(`${young} of ${recent.length} votes in 24h from accounts under ${o.newAccountDays} days old`)
  }
  return { flagged: reasons.length > 0, reasons }
}
export const accountOldEnough = (userCreatedAt: string | Date, minHours: number, now = Date.now()) =>
  now - new Date(userCreatedAt).getTime() >= minHours * 3600000
