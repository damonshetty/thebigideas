import { sql } from '@payloadcms/db-postgres'
/** Row locks inside the current Payload request transaction, so checks and saves can't interleave:
 * - a score save takes FOR SHARE on its idea and on its cited facts;
 * - a fact change/delete takes FOR UPDATE on that fact; an idea's EXAMPLE untick takes FOR UPDATE on the idea.
 * Ids are de-duplicated and sorted, and every caller locks ideas before facts, so lock order is consistent (no deadlock cycles).
 * Returns false (no lock taken) if there is no active transaction; /data-quality still catches anything that slips through. */
export const sortedIds = (ids: (number | string)[]) => [...new Set(ids.map(Number).filter((n) => Number.isInteger(n)))].sort((a, b) => a - b)
export async function lockRows(req: any, table: 'facts' | 'ideas', ids: (number | string)[], mode: 'share' | 'update'): Promise<boolean> {
  const nums = sortedIds(ids)
  if (!nums.length) return true
  const a: any = req?.payload?.db, tx = req?.transactionID ? await req.transactionID : undefined
  const db = tx ? a?.sessions?.[tx]?.db : undefined
  if (!db) { if (process.env.NODE_ENV !== 'test') console.warn(`[locks] no active transaction; ${table} lock skipped (/data-quality will still flag problems)`); return false }
  await db.execute(sql.raw(`select id from ${table === 'ideas' ? 'ideas' : 'facts'} where id in (${nums.join(',')}) order by id for ${mode === 'share' ? 'share' : 'update'}`))
  return true
}
export const lockFacts = (req: any, ids: (number | string)[], mode: 'share' | 'update') => lockRows(req, 'facts', ids, mode)
export const lockIdeas = (req: any, ids: (number | string)[], mode: 'share' | 'update') => lockRows(req, 'ideas', ids, mode)
