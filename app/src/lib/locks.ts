import { sql } from '@payloadcms/db-postgres'
/** Row-lock facts inside the current Payload request transaction, so a score's evidence check and a change to a cited fact
 * can't interleave: score saves take FOR SHARE on the cited facts, fact changes and deletes take FOR UPDATE on the fact.
 * Returns false (no lock taken) if there is no active transaction; /data-quality still catches anything that slips through. */
export async function lockFacts(req: any, ids: (number | string)[], mode: 'share' | 'update'): Promise<boolean> {
  const nums = [...new Set(ids.map(Number).filter((n) => Number.isInteger(n)))]
  if (!nums.length) return true
  const a: any = req?.payload?.db, tx = req?.transactionID ? await req.transactionID : undefined
  const db = tx ? a?.sessions?.[tx]?.db : undefined
  if (!db) { if (process.env.NODE_ENV !== 'test') console.warn('[locks] no active transaction; fact lock skipped (/data-quality will still flag problems)'); return false }
  await db.execute(sql.raw(`select id from facts where id in (${nums.join(',')}) order by id for ${mode === 'share' ? 'share' : 'update'}`))
  return true
}
