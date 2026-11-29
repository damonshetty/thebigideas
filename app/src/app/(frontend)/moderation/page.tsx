import { NOT_FOUND_META } from '@/lib/seo'
import { pageMeta } from '@/lib/seo'
import { Breadcrumbs } from '../seo-ui'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { db } from '@/lib/payload'
import { currentUser, peoples } from '@/lib/data'
import { isStaff } from '@/lib/access'
import { Empty } from '../components'
import { flagLabelList } from '@/lib/submissions/constants.mjs'
import { asMatches, loadMatchTitles } from '@/lib/submissions/db.mjs'
export const dynamic = 'force-dynamic'
// Non-staff get the generic 404 metadata (the page itself calls notFound()).
export async function generateMetadata() { const me = await currentUser(); return me && isStaff(me) ? pageMeta({ path: '/moderation', title: 'Moderation queue', description: 'Staff moderation queue for comments, points, submissions and reports.', alwaysNoindex: true }) : NOT_FOUND_META }
const fmt = (d: string) => new Date(d).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London' })
function Act({ c, id, opts }: { c: string; id: any; opts: [string, string][] }) {
  return (<form method="post" action="/actions/moderate" className="row">
    <input type="hidden" name="collection" value={c} /><input type="hidden" name="id" value={id} />
    <label className="small" style={{ fontWeight: 400 }}>Note <input name="note" type="text" style={{ width: 160 }} /></label>
    {opts.map(([v, l]) => <button key={v} className={`btn${v.match(/reject|hidden|dismiss/) ? ' ghost' : ''}`} name="value" value={v} style={{ padding: '6px 12px' }}>{l}</button>)}
  </form>)
}
export default async function Moderation() {
  const me = await currentUser(); if (!me || !isStaff(me)) notFound()
  const p = await db()
  const [comments, subs, reports, log, ideas, args, fixes] = await Promise.all([
    p.find({ collection: 'comments', where: { status: { equals: 'pending' } }, depth: 1, limit: 100, sort: 'createdAt' }),
    p.find({ collection: 'submissions', where: { moderationStatus: { equals: 'pending' } }, depth: 0, limit: 100, sort: 'createdAt' }),
    p.find({ collection: 'reports', where: { status: { equals: 'open' } }, limit: 100, sort: 'createdAt' }),
    p.find({ collection: 'moderation-log', limit: 15, sort: '-createdAt' }),
    p.find({ collection: 'ideas', where: { status: { equals: 'published' } }, limit: 500 }),
    p.find({ collection: 'arguments', where: { status: { equals: 'pending' } }, depth: 1, limit: 100, sort: 'createdAt' }),
    p.find({ collection: 'fact-corrections', where: { status: { equals: 'pending' } }, depth: 1, limit: 100, sort: 'createdAt' }),
  ])
  const pm = await peoples(ideas.docs.map((i: any) => i.id))
  const flagged = ideas.docs.filter((i: any) => pm.get(String(i.id))?.anomaly.flagged)
  const matchRows = subs.docs.flatMap((s: any) => asMatches(s.duplicateMatches))
  let matchTitles = new Map<string, string>()
  try { matchTitles = await loadMatchTitles((p.db as any).pool, matchRows) } catch { /* the queue still shows the id */ }
  return (<div className="queue">
    <Breadcrumbs crumbs={[{ name: 'Moderation' }]} here='/moderation' /><h1>Moderation queue</h1>
    <p className="muted">Staff only. Every decision is written to the moderation log. Full records are in the <Link href="/admin">admin panel</Link>.</p>
    <h2>Comments awaiting approval ({comments.totalDocs})</h2>
    {comments.docs.length ? <table><caption>Comments awaiting review</caption><thead><tr><th>Comment</th><th>On</th><th>When</th><th>Action</th></tr></thead><tbody>
      {comments.docs.map((c: any) => <tr key={c.id}><td><strong>{c.authorName}</strong>: {c.body}<br /><span className="small muted">{c.moderationMode === 'pre' ? 'Pre-moderated (new or under-18 member)' : 'Post-moderated'}</span></td>
        <td><Link href={`/idea/${c.idea?.slug}`}>{c.idea?.title}</Link></td><td className="small">{fmt(c.createdAt)}</td>
        <td><Act c="comments" id={c.id} opts={[['published', 'Approve'], ['rejected', 'Reject']]} /></td></tr>)}</tbody></table> : <Empty>Nothing waiting.</Empty>}
    <h2>For / Against points awaiting approval ({args.totalDocs})</h2>
    {args.docs.length ? <table><caption>Points awaiting review</caption><thead><tr><th>Point (opinion)</th><th>On</th><th>When</th><th>Action</th></tr></thead><tbody>
      {args.docs.map((a: any) => <tr key={a.id}><td><span className="tag opinion">{a.side === 'for' ? 'For' : 'Against'}</span> <strong>{a.authorName}</strong>: {a.text}</td>
        <td><Link href={`/idea/${a.idea?.slug}`}>{a.idea?.title}</Link></td><td className="small">{fmt(a.createdAt)}</td>
        <td><Act c="arguments" id={a.id} opts={[['published', 'Approve'], ['rejected', 'Reject']]} /></td></tr>)}</tbody></table> : <Empty>Nothing waiting.</Empty>}
    <h2>Submissions awaiting review ({subs.totalDocs})</h2>
    <p className="small muted">Automatic checks are a note for you. They never publish an idea and they never reject one. You decide.</p>
    {subs.docs.length ? <table><caption>Submissions awaiting review</caption><thead><tr><th>Idea</th><th>Checks</th><th>Licence</th><th>When</th><th>Action</th></tr></thead><tbody>
      {subs.docs.map((s: any) => {
        const labels = flagLabelList(s.screenFlags)
        const matches = asMatches(s.duplicateMatches)
        return <tr key={s.id}><td><strong>{s.title}</strong><br /><span className="small">{s.description}</span></td>
        <td className="small">{labels.length ? labels.map((label) => <span key={label} className="tag" style={{ margin: '0 4px 4px 0' }}>{label}</span>) : '—'}
          {s.suggestedCategorySlug && <><br />Suggested category: {s.suggestedCategorySlug} (not applied)</>}
          {matches.length > 0 && <ul>{matches.map((m: any, n: number) => {
            const key = m.kind === 'submission' ? `submission:${m.id}` : `idea:${m.slug}`
            const label = matchTitles.get(key) || (m.kind === 'submission' ? `Submission #${m.id}` : m.slug)
            const place = m.kind === 'new-ideas' ? 'New Ideas' : m.kind === 'submission' ? 'another submission' : 'main list'
            return <li key={key + n}>{m.slug ? <Link href={`/idea/${m.slug}`}>{label}</Link> : label} <span className="muted">({place})</span></li>
          })}</ul>}</td>
        <td className="small">{s.licenceVersion}<br />declarations ✓</td><td className="small">{fmt(s.createdAt)}</td>
        <td><Act c="submissions" id={s.id} opts={[['published', 'Publish to New Ideas'], ['changes_requested', 'Ask for changes'], ['rejected', 'Reject']]} /></td></tr>
      })}</tbody></table> : <Empty>Nothing waiting.</Empty>}
    <h2>Open reports ({reports.totalDocs})</h2>
    {reports.docs.length ? <table><caption>Open reports</caption><thead><tr><th>Target</th><th>Reason</th><th>Details</th><th>Action</th></tr></thead><tbody>
      {reports.docs.map((r: any) => <tr key={r.id}><td className="small">{r.targetCollection} #{r.targetId}</td><td>{r.reason}</td><td className="small">{r.details || '—'}</td>
        <td><Act c="reports" id={r.id} opts={[['actioned', 'Mark actioned'], ['dismissed', 'Dismiss']]} /></td></tr>)}</tbody></table> : <Empty>No open reports.</Empty>}
    <h2>Source or correction suggestions ({fixes.totalDocs})</h2>
    <p className="small muted">Leads only. Nothing here changes a fact. Open the suggested source; only if it is official or primary, edit the fact yourself in the admin and confirm it. Under-18 senders are marked.</p>
    {fixes.docs.length ? <table><caption>Source or correction suggestions</caption><thead><tr><th>Fact</th><th>Suggested source</th><th>Note</th><th>Action</th></tr></thead><tbody>
      {fixes.docs.map((x: any) => <tr key={x.id}><td className="small">#{x.fact?.id ?? x.fact} {x.fact?.field}{x.fromMinor ? <> <span className="tag">Under 18</span></> : null}</td>
        <td className="small">{x.sourceUrl ? <a href={x.sourceUrl} rel="nofollow noopener noreferrer" target="_blank">{x.sourceUrl}</a> : '—'}</td><td className="small">{x.note}</td>
        <td><Act c="fact-corrections" id={x.id} opts={[['used_as_lead', 'Keep as lead'], ['rejected', 'Reject']]} /></td></tr>)}</tbody></table> : <Empty>No suggestions waiting.</Empty>}
    <h2>Vote anomaly flags ({flagged.length})</h2>
    {flagged.length ? <ul>{flagged.map((i: any) => <li key={i.id}><Link href={`/idea/${i.slug}`}>{i.title}</Link>: {pm.get(String(i.id))!.anomaly.reasons.join('; ')}</li>)}</ul> : <Empty>No unusual voting detected.</Empty>}
    <h2>Recent moderation log</h2>
    {log.docs.length ? <table><caption>Moderation log</caption><thead><tr><th>When</th><th>Target</th><th>Action</th><th>Note</th></tr></thead><tbody>
      {log.docs.map((l: any) => <tr key={l.id}><td className="small">{fmt(l.createdAt)}</td><td className="small">{l.targetCollection} #{l.targetId}</td><td className="small">{l.action}</td><td className="small">{l.reason || '—'}</td></tr>)}</tbody></table> : <Empty>No decisions yet.</Empty>}
  </div>)
}
