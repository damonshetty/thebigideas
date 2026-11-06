// Delete fact suggestions dealt with more than N months ago (siteConfig / TBI_FACT_CORRECTION_RETENTION_MONTHS; default 12).
// Pending suggestions are never removed. Safe to run any time; cron example in README. Do not add a Cursor routine.
import fs from 'node:fs'
import pg from 'pg'
// Resolve compiled-free TS via dynamic import of the built path is awkward in mjs; keep SQL here mirroring lib/factCorrections.ts.
const env = fs.existsSync(new URL('../.env', import.meta.url))
  ? fs.readFileSync(new URL('../.env', import.meta.url), 'utf8') : ''
const url = process.env.DATABASE_URL || env.match(/DATABASE_URL=(.*)/)?.[1]
if (!url) { console.error('prune-fact-corrections: DATABASE_URL missing'); process.exit(1) }
const months = Number(process.env.TBI_FACT_CORRECTION_RETENTION_MONTHS || 12)
if (!Number.isFinite(months) || months < 1) { console.error('prune-fact-corrections: retention months must be >= 1'); process.exit(1) }
const c = new pg.Client({ connectionString: url }); await c.connect()
const r = await c.query(
  `DELETE FROM fact_corrections
   WHERE status IN ('used_as_lead', 'rejected')
     AND dealt_at IS NOT NULL
     AND dealt_at < (now() - ($1::text || ' months')::interval)`,
  [String(Math.floor(months))],
)
console.log(`prune-fact-corrections: removed ${r.rowCount} suggestions older than ${Math.floor(months)} months after dealt-with`); await c.end()
