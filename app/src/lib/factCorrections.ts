/** Fact-correction (suggest a source) retention: purge dealt-with rows after N months.
 *  Pending suggestions are never purged. Account deletion removes a member's rows immediately (see account.ts).
 *  Retention months come from siteConfig (easy to change; env TBI_FACT_CORRECTION_RETENTION_MONTHS). */
import { siteConfig } from './siteConfig'

export type PurgeDb = { query(sql: string, args?: unknown[]): Promise<{ rowCount?: number | null }> }

/** Delete suggestions that were dealt with (kept as a lead or rejected) more than `months` ago.
 *  Pending rows are never touched. Returns how many rows were removed. */
export async function purgeDealtFactCorrections(
  db: PurgeDb,
  months = siteConfig.factCorrectionRetentionMonths,
  now = Date.now(),
) {
  if (!Number.isFinite(months) || months < 1) throw new Error('factCorrectionRetentionMonths must be at least 1')
  // Calendar months via Postgres interval; cutoff is exclusive of the retention window.
  const r = await db.query(
    `DELETE FROM fact_corrections
     WHERE status IN ('used_as_lead', 'rejected')
       AND dealt_at IS NOT NULL
       AND dealt_at < ($1::timestamptz - ($2::text || ' months')::interval)`,
    [new Date(now), String(Math.floor(months))],
  )
  return r.rowCount ?? 0
}

let lastPurge = 0
/** In-process schedule: at most once a day per server process, piggy-backed on normal traffic (same idea as rate-limit prune). */
export async function maybePurgeFactCorrections(db: PurgeDb, now = Date.now(), everyMs = 24 * 3600_000) {
  if (now - lastPurge < everyMs) return null
  lastPurge = now
  try {
    const n = await purgeDealtFactCorrections(db, siteConfig.factCorrectionRetentionMonths, now)
    console.log(`prune-fact-corrections: removed ${n} suggestions older than ${siteConfig.factCorrectionRetentionMonths} months after dealt-with`)
    return n
  } catch (e) {
    console.error('prune-fact-corrections: purge failed', e)
    return null
  }
}

/** Reset the in-process timer (tests only). */
export function _resetFactCorrectionPurgeClock() { lastPurge = 0 }
