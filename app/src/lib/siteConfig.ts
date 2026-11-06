/** Site rules. Values marked PENDING await Damon's decision. Override via env for local testing. */
const n = (k: string, d: number) => (process.env[k] ? Number(process.env[k]) : d)
export const siteConfig = {
  minAge: n('TBI_MIN_AGE', 13), // Damon's decision: 13+ with safeguards for under-18s
  minAgePending: false,
  // Under-18s: every comment is pre-moderated (adults: only their first N)
  preModerateAllMinorComments: true,
  turnstileEnabled: process.env.TBI_TURNSTILE === 'on', // stub: off locally, no keys
  minAccountAgeHours: n('TBI_MIN_ACCOUNT_AGE_HOURS', 24), // votes from younger accounts are refused
  minBallots: n('TBI_MIN_BALLOTS', 5), // People's rank for an idea shows only after this many ballots
  voteHalfLifeDays: n('TBI_VOTE_HALF_LIFE_DAYS', 365), // vote weight halves every N days
  preModerateFirstComments: n('TBI_PREMOD_COMMENTS', 3), // first N comments per member are pre-moderated
  anomaly: { maxVotesPerHourPerIdea: n('TBI_ANOMALY_VOTES_HOUR', 20), maxNewAccountShare: 0.5, newAccountDays: 7, minSample: 5 },
  // Damon decided 6 Nov 2026: delete fact suggestions 12 months after dealt with (kept as a lead or rejected). Pending never purged.
  factCorrectionRetentionMonths: n('TBI_FACT_CORRECTION_RETENTION_MONTHS', 12),
  limits: { signup: [5, 3600], comment: [10, 3600], report: [20, 3600], vote: [30, 3600], submit: [5, 3600], reset: [5, 3600], export: [5, 3600], deleteAccount: [5, 3600], argument: [10, 3600], correction: [5, 3600] } as Record<string, [number, number]>,
}
