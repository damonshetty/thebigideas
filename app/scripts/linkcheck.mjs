// Read-only link checker + stale-fact list for Damon to check by hand. Never edits or deletes anything.
// Weekly freshness + link check. Usage: node scripts/linkcheck.mjs [--no-net] [--only <url-prefix>] [--no-files]
//   -> writes ../docs/reports/linkcheck-YYYYMMDD.md and .csv, and stores each URL's result in the source_checks table
//      (shown to staff on /data-quality). Read-only towards content: never edits facts. Not scheduled here: Damon schedules it.
import fs from 'node:fs'; import pg from 'pg'
import { verdictOf, VERDICT_TEXT, needsCheck } from './source-verdict.mjs'
const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : undefined }
const ONLY = arg('--only'), NOFILES = process.argv.includes('--no-files')
const url = process.env.DATABASE_URL || fs.readFileSync(new URL('../.env', import.meta.url), 'utf8').match(/^DATABASE_URL=(.*)$/m)?.[1]
const UA = 'TheBigIdeas-linkcheck/1.0 (+https://thebigideas.org/about; bot)'
const db = new pg.Client({ connectionString: url }); await db.connect()
const q = async (s) => (await db.query(s)).rows
const rows = [
  ...(await q(`select 'fact' kind, f.id::text id, i.slug idea, f.field label, f.source_url url, f.source_type stype, f.status, f.checked_on from facts f left join ideas i on i.id=f.idea_id`)),
  ...(await q(`select 'credit' kind, c.id::text id, i.slug idea, c.name label, c.source_url url, null stype, null status, c.checked_on from ideas_credits c join ideas i on i.id=c._parent_id where c.source_url is not null`)),
  ...(await q(`select 'idea-link' kind, l.id::text id, null idea, coalesce(l.note,'') label, l.source_url url, null stype, null status, l.checked_on from idea_links l where l.source_url is not null`)),
  ...(await q(`select 'lead' kind, l.id::text id, null idea, l.note label, l.url, 'lead' stype, l.outcome status, l.checked_on from leads l where l.url is not null`)),
]
const now = new Date(), yearAgo = new Date(now); yearAgo.setFullYear(now.getFullYear() - 1)
const stale = rows.filter((r) => r.kind === 'fact' && r.checked_on && new Date(r.checked_on) < yearAgo)
const urls = [...new Set(rows.map((r) => r.url).filter((u) => /^https?:\/\//.test(u || '') && (!ONLY || u.startsWith(ONLY))))]
const result = new Map()
async function check(u) {
  for (const method of ['HEAD', 'GET']) {
    try { const ac = new AbortController(), t = setTimeout(() => ac.abort(), 15000)
      const r = await fetch(u, { method, redirect: 'follow', signal: ac.signal, headers: { 'user-agent': UA, accept: 'text/html,application/pdf,*/*' } }); clearTimeout(t)
      if (method === 'HEAD' && [403, 405, 400, 501].includes(r.status)) continue
      return { url: u, status: r.status, final: r.url !== u ? r.url : '' }
    } catch (e) { if (method === 'GET') return { url: u, status: 0, final: '', err: String(e.cause?.code || e.name || e) } }
  }
  return { status: 0, final: '' }
}
if (!process.argv.includes('--no-net')) {
  const queue = [...urls]; await Promise.all(Array.from({ length: 6 }, async () => { while (queue.length) { const u = queue.shift(); result.set(u, await check(u)) } }))
}
const verdict = (r) => { const v = verdictOf(r); return v === 'ok' ? 'ok' : v === 'not-checked' ? 'not checked' : `${VERDICT_TEXT[v]}${r?.status ? ` (${r.status})` : r?.err ? ` (${r.err})` : ''}` }
// Store results for the staff report (one row per URL, latest check wins).
await db.query(`create table if not exists source_checks (url text primary key, http int, verdict text not null, final_url text, err text, checked_at timestamptz not null default now())`)
for (const [u, r] of result) await db.query(`insert into source_checks (url, http, verdict, final_url, err, checked_at) values ($1,$2,$3,$4,$5,now()) on conflict (url) do update set http=excluded.http, verdict=excluded.verdict, final_url=excluded.final_url, err=excluded.err, checked_at=excluded.checked_at`, [u, r.status, verdictOf(r), r.final || null, r.err || null])
await db.end()
if (NOFILES) { const bad = [...result.values()].filter((r) => needsCheck(verdictOf(r))).length; console.log(`linkcheck: ${result.size} urls, ${bad} need a manual check (no files written)`); process.exit(0) }
const day = now.toISOString().slice(0, 10).replace(/-/g, '')
fs.mkdirSync(new URL('../../docs/reports/', import.meta.url), { recursive: true })
const csv = ['kind,id,idea,label,url,source_type,status,checked_on,http,verdict,redirected_to',
  ...rows.map((r) => { const x = result.get(r.url); return [r.kind, r.id, r.idea, r.label, r.url, r.stype, r.status, r.checked_on ? new Date(r.checked_on).toISOString().slice(0, 10) : '', x?.status ?? '', verdict(x), x?.final ?? ''].map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',') })].join('\n')
fs.writeFileSync(new URL(`../../docs/reports/linkcheck-${day}.csv`, import.meta.url), csv + '\n')
const bad = rows.filter((r) => needsCheck(verdictOf(result.get(r.url))))
const esc = (s) => String(s ?? '').replace(/\|/g, '\\|')
const md = [`# Link check and stale facts (${now.toISOString().slice(0, 10)})`, '',
  'Read-only report for Damon to check by hand. Nothing was changed or deleted. "Blocked to bots" usually means the site refuses automated requests; open it in a browser.', '',
  `Checked ${urls.length} distinct URLs from ${rows.length} rows (facts, credits, idea links, leads).`, '',
  `## Facts with checkedOn older than 12 months (${stale.length})`, '', stale.length ? '| Idea | Fact | Checked on | Source |\n|---|---|---|---|\n' + stale.map((r) => `| ${esc(r.idea)} | ${esc(r.label)} | ${new Date(r.checked_on).toISOString().slice(0, 10)} | ${esc(r.url)} |`).join('\n') : 'None.', '',
  `## Links that need a manual check (${bad.length})`, '', bad.length ? '| Kind | Idea | Item | URL | Result |\n|---|---|---|---|---|\n' + bad.map((r) => `| ${r.kind} | ${esc(r.idea)} | ${esc(r.label).slice(0, 60)} | ${esc(r.url)} | ${verdict(result.get(r.url))} |`).join('\n') : (result.size ? 'None.' : 'Network check skipped (--no-net).'), '',
  `Full list: linkcheck-${day}.csv`].join('\n')
fs.writeFileSync(new URL(`../../docs/reports/linkcheck-${day}.md`, import.meta.url), md + '\n')
console.log(`linkcheck: ${urls.length} urls, ${bad.length} need a manual check, ${stale.length} stale facts -> docs/reports/linkcheck-${day}.md`)
