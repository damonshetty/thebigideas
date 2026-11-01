import { pageMeta } from '@/lib/seo'
import { Breadcrumbs } from '../seo-ui'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { db } from '@/lib/payload'
import { currentUser } from '@/lib/data'
import { isStaff } from '@/lib/access'
import { CRITERIA_KEYS, gapTotals, quality } from '@/lib/quality'
import { TableWrap } from '../components'
import { scoreEvidenceProblems } from '@/lib/scoreEvidence'
export const dynamic = 'force-dynamic'
export const metadata = pageMeta({ path: '/data-quality', title: 'Data quality (staff)', description: 'Staff view of missing criteria, unconfirmed facts and evidence gaps for each idea.', alwaysNoindex: true })
const LABEL: Record<string, string> = { reach: 'Reach', depth: 'Depth', longevity: 'Longevity', enabling: 'Enabling', recognition: 'Recognition', originality: 'Originality' }
export default async function DataQuality({ searchParams }: any) {
  const me = await currentUser(); if (!me || !isStaff(me)) notFound()
  const sp = await searchParams, gap = CRITERIA_KEYS.includes(sp?.missing) ? sp.missing : null, showEx = sp?.examples === '1'
  const pool = ((await db()).db as any).pool
  const ideas = (await pool.query(`select id, title, slug, status, coalesce(is_example,false) "isExample" from ideas where type <> 'user_submitted' ${showEx ? '' : 'and not coalesce(is_example,false)'}`)).rows
  const facts = (await pool.query(`select idea_id "ideaId", supports, kind, status, checked_on "checkedOn" from facts`)).rows
  const leads = new Map<number, number>((await pool.query(`select idea_id, count(*)::int n from leads where outcome <> 'confirmed' and idea_id is not null group by 1`)).rows.map((r: any) => [r.idea_id, r.n]))
  const noReviewer = (await pool.query(`select f.id, f.field, f.confirmed_at "confirmedAt", i.title, i.slug from facts f join ideas i on i.id = f.idea_id where f.status = 'confirmed' and f.confirmed_by_id is null ${showEx ? '' : 'and not coalesce(i.is_example,false)'} order by f.id`)).rows
  // Scores whose sub-scores no longer cite a confirmed official/primary fact (e.g. a cited fact was later unconfirmed or relabelled secondary).
  const p = await db()
  const allScores = (await p.find({ collection: 'scores', depth: 0, pagination: false, overrideAccess: true })).docs as any[]
  const exIdea = new Set<number>((await pool.query('select id from ideas where coalesce(is_example,false)')).rows.map((r: any) => r.id))
  // The exemption follows the idea: check every score on a non-example idea, whatever its own isExample flag says.
  const scoreDocs = allScores.filter((d) => !exIdea.has(d.idea))
  const allIdeas = new Map<number, any>((await pool.query('select id, title, slug from ideas')).rows.map((r: any) => [r.id, r]))
  const evIds = [...new Set(scoreDocs.flatMap((d) => (d.subScores ?? []).flatMap((x: any) => x.evidence ?? [])))]
  const evFacts = evIds.length ? (await p.find({ collection: 'facts', where: { id: { in: evIds } }, depth: 0, pagination: false, overrideAccess: true })).docs as any[] : []
    const badScores = scoreDocs.map((d) => ({ d, idea: allIdeas.get(d.idea), problems: [...(d.isExample ? ['Marked EXAMPLE but its idea is not an EXAMPLE idea (the flag must follow the idea; re-save the score to fix).'] : []), ...scoreEvidenceProblems(d.idea, d.subScores ?? [], evFacts)] })).filter((x) => x.problems.length)
  const all = quality(ideas, facts, leads), totals = gapTotals(all)
  const rows = gap ? all.filter((r) => r.missing.includes(gap)) : all
  return (<article>
    <Breadcrumbs crumbs={[{ name: 'Data quality' }]} here='/data-quality' /><h1>Data quality</h1>
    <p className="small muted">Staff only. Counts confirmed facts per scoring criterion for every idea{showEx ? '' : ' (EXAMPLE records hidden)'}. Sorted by fewest criteria covered. Nothing here is scored.</p>
    <nav aria-label="Filter by missing criterion"><ul className="chips">
      <li><Link href="/data-quality" aria-current={!gap ? 'page' : undefined}>All ({all.length})</Link></li>
      {CRITERIA_KEYS.map((k) => <li key={k}><Link href={`/data-quality?missing=${k}`} aria-current={gap === k ? 'page' : undefined}>{`Missing ${LABEL[k]} (${totals[k]})`}</Link></li>)}
    </ul></nav>
    <TableWrap label="Ideas by missing criteria"><table className="dq-table"><caption>Ideas by missing criteria</caption><thead><tr><th>Idea</th><th>Status</th><th>Covered</th>{CRITERIA_KEYS.map((k) => <th key={k}>{LABEL[k]}</th>)}<th>Downsides</th><th>Open leads</th><th>Stale (&gt;1y)</th></tr></thead><tbody>
      {rows.map((r) => <tr key={r.id}><td><Link href={`/idea/${r.slug}?preview=1`}>{r.title}</Link> <Link className="small" href={`/admin/collections/ideas/${r.id}`}>edit</Link></td>
        <td><span className={`tag ${r.status === 'published' ? '' : 'draft'}`}>{r.status}</span></td><td>{`${r.covered} of 6`}</td>
        {CRITERIA_KEYS.map((k) => <td key={k} className={r.counts[k] ? '' : 'gap'}>{r.counts[k] || <span>missing</span>}</td>)}
        <td>{r.downsides}</td><td>{r.openLeads}</td><td>{r.stale}</td></tr>)}
    </tbody></table></TableWrap>
    <h2 id="score-evidence">Scores without official or primary evidence</h2>
    <p className="small muted">Every entered sub-score must cite at least one confirmed official or primary fact for that criterion. Secondary facts do not count (Damon, 1 Nov 2026). New saves that break this are blocked; this list catches scores whose cited facts changed later.</p>
    {badScores.length ? <TableWrap label="Scores without qualifying evidence"><table className="dq-table"><caption>Scores without qualifying evidence</caption><thead><tr><th>Idea</th><th>Problem</th><th>Edit</th></tr></thead><tbody>
      {badScores.map(({ d, idea, problems }) => <tr key={d.id}><td>{idea ? <Link href={`/idea/${idea.slug}?preview=1`}>{idea.title}</Link> : `Idea ${d.idea}`}</td><td className="small">{problems.join(' ')}</td><td><Link href={`/admin/collections/scores/${d.id}`}>{`Score ${d.id}`}</Link></td></tr>)}
    </tbody></table></TableWrap> : <p>None. Every entered sub-score cites a confirmed official or primary fact.</p>}
    <h2 id="no-reviewer">Confirmed with no reviewer</h2>
    <p className="small muted">Confirmed facts with no recorded reviewer (confirmedBy). Each needs re-checking and confirming by a named staff member.</p>
    {noReviewer.length ? <TableWrap label="Confirmed facts with no reviewer"><table className="dq-table"><caption>Confirmed facts with no reviewer</caption><thead><tr><th>Fact</th><th>Idea</th><th>Edit</th></tr></thead><tbody>
      {noReviewer.map((f: any) => <tr key={f.id}><td>{f.field}</td><td><Link href={`/idea/${f.slug}?preview=1`}>{f.title}</Link></td><td><Link href={`/admin/collections/facts/${f.id}`}>{`Fact ${f.id}`}</Link></td></tr>)}
    </tbody></table></TableWrap> : <p>None. Every confirmed fact has a named reviewer.</p>}
  </article>)
}
