import path from 'node:path'
import { NOT_FOUND_META } from '@/lib/seo'
import OwidEmbed from '../../OwidEmbed'
import { owidChartUrl, OWID_LICENCE } from '@/lib/owid'
import { methodPath } from '@/lib/methodVersion'
import { authorLabeller } from '@/lib/authors'
import { isStaff } from '@/lib/access'
import { splitFacts } from '@/lib/facts'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { pageMeta, ideaArticleLd, clip } from '@/lib/seo'
import { Breadcrumbs, JsonLd } from '../../seo-ui'
import { db } from '@/lib/payload'
import { currentMethod, currentUser, howStats, methodByVersion, peoples, scoreFor, scoreHistory } from '@/lib/data'
import { HowItWorks } from '../../HowItWorks'
import { countHowFacts } from '@/lib/howItWorks'
import { badgeHtml, citations, confidence, publicCredits, scoreChanges, uncertaintyText } from '@/lib/insights'
import { SITE } from '@/lib/payload'
import CopyBox from '../../CopyBox'
import { siteConfig } from '@/lib/siteConfig'
import PeoplesBadge from '../../PeoplesBadge'
import ReportButton from '../../ReportButton'
import CommentForm from './CommentForm'
import { ConfidenceMeter, DraftMethodBanner, Empty, ExampleBanner, TableWrap, isProvisional } from '../../components'
import VoteButton from './VoteButton'
import ArgumentForm from './ArgumentForm'
import FamilyGraph from './FamilyGraph'
import { familyTree, forAgainst } from '@/lib/relations'
import { portfolioMode } from '@/lib/portfolio'
import { readIdeaRecord } from '@/lib/ideaRecords'
import { buildScoreNarrowing, criteriaOf } from '@/lib/scoreNarrowing'
import { ScoreNarrowingPanel } from './ScoreNarrowing'
export const dynamic = 'force-dynamic'
async function get(slug: string, user?: any) {
  const p = await db()
  return (await p.find({ collection: 'ideas', where: { slug: { equals: slug } }, limit: 1, depth: 1, overrideAccess: false, user })).docs[0] as any
}
/** Staff-only draft preview: /idea/<slug>?preview=1. Everyone else gets the public view (drafts 404). */
async function previewUser(sp: any) {
  if (portfolioMode() || !(await sp)?.preview) return undefined
  const me = await currentUser(); return me && isStaff(me as any) ? me : undefined
}
export async function generateMetadata({ params, searchParams }: any) {
  const i = await get((await params).slug, await previewUser(searchParams)); if (!i) return NOT_FOUND_META
  return pageMeta({ path: `/idea/${i.slug}`, type: 'article', title: clip(i.title), description: i.summary || `${i.title}: sourced facts, the evidence-based Big Ideas Score and the People’s rank on The Big Ideas.` })
}
const fmt = (d: string) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
const SECONDARY_TIP = 'A reliable summary of an official or primary source (for example the IEEE History Center wiki), not the original. Checked and confirmed by staff.'
function SourceLink({ f }: { f: any }) {
  const link = <a href={f.sourceUrl} rel="nofollow noopener" target="_blank">{f.sourceType === 'secondary' ? 'source' : `${f.sourceType} source`}</a>
  if (f.sourceType !== 'secondary') return link
  return <>{link} <span className="tag secondary" title={SECONDARY_TIP}>Secondary source</span> <Link href="/method#secondary-sources" className="small">What is this?<span className="sr-only"> (secondary sources explained)</span></Link></>
}

export default async function Idea({ params, searchParams }: any) {
  const pu = await previewUser(searchParams)
  const i = await get((await params).slug, pu); if (!i) notFound()
  const isDraft = i.status !== 'published'
  const pf = portfolioMode()
  const locked = isDraft || pf // no votes, comments, points, reports or suggestions
  const p = await db()
  const isNew = i.type === 'user_submitted'
  const all = (await p.find({ collection: 'facts', where: { and: [{ idea: { equals: i.id } }, { status: { equals: 'confirmed' } }, { sourceType: { in: ['official', 'primary', 'secondary'] } }] }, limit: 200, overrideAccess: false, user: pu })).docs as any[]
  const { facts, downsides } = splitFacts(all)
  const pending = pu ? (await p.find({ collection: 'facts', where: { and: [{ idea: { equals: i.id } }, { status: { equals: 'unconfirmed' } }] }, limit: 200, overrideAccess: false, user: pu, sort: 'supports' })).docs as any[] : []
  const comments = (await p.find({ collection: 'comments', where: { idea: { equals: i.id } }, limit: 100, overrideAccess: false, sort: 'createdAt' })).docs as any[]
  const s = isNew ? null : await scoreFor(i.id)
  const pr = (await peoples([i.id])).get(String(i.id))!
  const hs = await howStats([i.id]); const curM: any = s ? s.method : await currentMethod()
  const record = readIdeaRecord(path.join(process.cwd(), '..', 'research', 'ideas'), i.slug)
  const wanted = record?.scoring?.method_version ? String(record.scoring.method_version) : ''
  const methodDoc: any = !wanted ? null : (curM && String(curM.version) === wanted ? curM : await methodByVersion(wanted))
  const narrowing = buildScoreNarrowing({ methodVersion: wanted || null, criteria: criteriaOf(methodDoc), scoring: record?.scoring ?? null })
  const hf = countHowFacts(all.map((f) => ({ kind: f.kind, confirmedAt: f.confirmedAt, isExample: i.isExample })))
  const me = await currentUser()
  const hist = s ? scoreChanges(await scoreHistory(i.id)) : []
  const conf = s ? confidence(s.calc, facts.length) : null
  const lastChecked = facts.map((f) => f.checkedOn).filter(Boolean).sort().pop()
  const credits = publicCredits(i.credits, i.creditType)
  const owid = ((i.owidCharts ?? []) as any[]).map((c) => ({ src: owidChartUrl(c.url), title: c.title })).filter((c): c is { src: string; title: string } => !!c.src && !!c.title)
  const leads = pu ? (await p.find({ collection: 'leads', where: { idea: { equals: i.id } }, limit: 100, overrideAccess: false, user: pu })).docs as any[] : []
  const url = `${SITE}/idea/${i.slug}`
  const cite = citations({ title: i.title, url, accessed: new Date(), version: s?.method.version })
  const badge = s ? badgeHtml({ title: i.title, url, score: s.calc.total, version: s.method.version, asOf: new Date(s.doc.computedAt ?? Date.now()), isExample: i.isExample || s.doc.isExample }) : null
  const rawLinks = (await p.find({ collection: 'idea-links', where: { or: [{ from: { equals: i.id } }, { to: { equals: i.id } }] }, depth: 0, limit: 100, overrideAccess: false })).docs as any[]
  const otherIds = [...new Set(rawLinks.flatMap((l) => [l.from, l.to]).map(String))]
  const others = otherIds.length ? (await p.find({ collection: 'ideas', where: { and: [{ id: { in: otherIds } }, { status: { equals: 'published' } }] }, depth: 0, limit: 100, overrideAccess: false })).docs as any[] : []
  const byId = new Map(others.map((o) => [String(o.id), o]))
  const tree = familyTree(i.id, rawLinks, new Set(byId.keys()))
  const argDocs = (await p.find({ collection: 'arguments', where: { idea: { equals: i.id } }, depth: 1, limit: 100, overrideAccess: false, sort: 'createdAt' })).docs as any[]
  const fa = forAgainst(argDocs as any)
  const who = await authorLabeller(p, [...comments, ...argDocs])
  const treeRows = [...tree.parents, ...tree.children]
  const gNodes = [{ id: String(i.id), label: i.title, slug: i.slug, self: true }, ...treeRows.map((r) => { const o = byId.get(String(r.other))!; return { id: String(o.id), label: o.title, slug: o.slug } })]
  const gEdges = treeRows.map((r) => ({ from: String(r.link.to), to: String(r.link.from), label: r.label.toLowerCase() }))
  const top = comments.filter((c) => !c.parent), replies = (id: any) => comments.filter((c) => (c.parent?.id ?? c.parent) === id)
  return (<article>
    <Breadcrumbs crumbs={[...(i.categories?.[0] ? [{ name: i.categories[0].name, path: `/category/${i.categories[0].slug}` }] : []), { name: i.title }]} here={`/idea/${i.slug}`} />
    {!isDraft && <JsonLd data={ideaArticleLd(i, [...facts, ...downsides], lastChecked)} />}
    {i.isExample && <ExampleBanner />}
    {isDraft && <aside className="draft-banner" role="note"><strong>Draft preview (staff only).</strong> This idea is <strong>{i.status}</strong> and not public. It has no score: the scoring rubric is awaiting review. <Link href={`/admin/collections/ideas/${i.id}`}>Edit in admin</Link></aside>}
    <h1>{i.title}</h1>
    {i.summary && <p className="lede">{i.summary}</p>}
    <p className="small muted">{[i.type?.replace('_', ' '), i.originDate, i.originPlace].filter(Boolean).join(' · ')}</p>
    <div className="two">
      <section className="card" aria-labelledby="bis">
        <span className="tag">Big Ideas Score</span>
        <h2 id="bis" style={{ marginTop: 10, fontSize: 22 }}>Evidence-based score</h2>
        {isNew ? <p className="muted">New Ideas are not scored. They are ranked by People’s votes only until they have verifiable impact facts.</p>
        : s ? <>
          {isProvisional(s.method.status) && <DraftMethodBanner version={s.method.version} />}
          {s.doc.isExample && <p><span className="tag example">Example numbers, not real</span></p>}
          <p className="score">{s.calc.total ?? '—'}<span className="muted" style={{ fontSize: 18 }}> / 100</span></p>
          <p className="small">{uncertaintyText(s.calc)} Method <Link href={methodPath(s.method.version)}>v{s.method.version}</Link>.</p>
          <ConfidenceMeter c={conf!} />
          <h3 className="small-h">Sub-scores</h3>
          <ul className="subbars">{s.method.criteria.map((c: any) => { const v = s.doc.subScores?.find((x: any) => x.key === c.key)?.value
            return <li key={c.key}><span className="sb-l">{c.label} <span className="muted small">({c.weight}% weight)</span></span>
              {v == null ? <span className="sb-v muted">No sourced data</span> : <><span className="bar sb-b" aria-hidden><i style={{ width: `${v}%` }} /></span><span className="sb-v"><strong>{v}</strong><span className="sr-only"> out of 100</span></span></>}</li> })}</ul></>
        : <p className="muted">Not yet scored.</p>}
      </section>
      <section className="card" aria-labelledby="pr">
        <span className="tag opinion">Opinion</span>
        <h2 id="pr" style={{ marginTop: 10, fontSize: 22 }}>People’s rank</h2>
        <p><PeoplesBadge p={pr} /></p>
        <p className="small muted">Votes fade with age and never change the Big Ideas Score. Shown after {siteConfig.minBallots} ballots.</p>
        <p className="small muted">{pr.ballots} member{pr.ballots === 1 ? '' : 's'} voted.</p>
        {pf ? <p className="small muted">Voting is turned off in portfolio mode.</p> : isDraft ? <p className="small muted">Voting is off in draft preview.</p> : <VoteButton ideaId={i.id} signedIn={!!me} />}
      </section>
    </div>
    {narrowing.show ? <ScoreNarrowingPanel model={narrowing} /> : null}
    <HowItWorks kind="idea" scored={!!s} method={curM} example={!!i.isExample} confirmedFacts={hf.n} dates={[hf.last, i.isExample || s?.doc.isExample ? null : s?.doc.computedAt, hs.lastBallot]} ballots={pr.ballots} minBallots={siteConfig.minBallots} votingOff={pf} />
    {owid.length > 0 && <section aria-labelledby="h-owid"><h2 id="h-owid">Context from Our World in Data</h2>
      {owid.map((c, n) => <figure key={n} className="owid">
        <OwidEmbed src={c.src} title={c.title} />
        <figcaption className="small muted">Chart: <a href={c.src} rel="noopener" target="_blank">{c.title}<span className="sr-only"> (opens in a new tab)</span></a>, Our World in Data, licensed under <a href={OWID_LICENCE.url} rel="license noopener" target="_blank">{OWID_LICENCE.name}<span className="sr-only"> (opens in a new tab)</span></a>. Context only: it does not feed the Big Ideas Score.</figcaption></figure>)}
    </section>}
    {!isNew && <p className="small"><Link href={`/who-invented/${i.slug}`}>Who invented {i.title}?</Link></p>}
    {credits.kind !== 'none' && <><h2>Credit {credits.kind === 'shared' && <span className="tag">Shared credit</span>}{credits.kind === 'disputed' && <span className="tag draft">Disputed</span>}</h2>
      <p className="small muted">{credits.kind === 'shared' ? 'Sources credit more than one originator. Listed in no order of importance.' : credits.kind === 'disputed' ? 'Sources disagree about who should be credited. We list each sourced claim and do not pick a side.' : 'Credited by the source below.'} Only credits with an official or primary source are shown.</p>
      <ul className="credits">{credits.list.map((c, n) => <li key={n}><strong>{c.name}</strong>{c.role && <span className="muted small"> · {c.role}</span>}
        {c.contribution && <p className="small" style={{ margin: '2px 0' }}>{c.contribution}</p>}
        <p className="small muted" style={{ margin: 0 }}>Source: <a href={c.sourceUrl!} rel="nofollow noopener" target="_blank">{c.sourceTitle || 'source'}</a>{c.checkedOn && <> · checked {fmt(c.checkedOn)}</>}</p></li>)}</ul></>}
    <h2>Sourced facts</h2>
    {lastChecked && <p className="small muted">Facts last checked {fmt(lastChecked)}.</p>}
    {facts.length ? <TableWrap label="Sourced facts"><table><caption>Sourced facts</caption><thead><tr><th>Fact</th><th>Supports</th><th>Source</th><th>Checked on</th></tr></thead><tbody>
      {facts.map((f) => <tr key={f.id}><td>{f.field}: <strong>{f.value}</strong> {f.unit}</td><td>{f.supports ? <Link href={`/method#c-${f.supports}`}>{f.supports}</Link> : '—'}</td>
        <td><SourceLink f={f} />{f.sourceNote ? <span className="small muted src-note">{f.sourceNote}</span> : null}{!locked && <> <Link className="fix-link small" href={`/suggest/${f.id}`}>Suggest a source or correction<span className="sr-only"> for {f.field}</span></Link></>}</td><td>{fmt(f.checkedOn)}</td></tr>)}
    </tbody></table></TableWrap> : <Empty>No confirmed facts yet. Only staff-confirmed facts from official, primary or clearly labelled secondary sources appear here.</Empty>}
    <h2 id="ask-sources">Ask the sources</h2>
    <p className="small muted">Questions use only the quotations stored for this idea. If they do not support the claim, the answer is a refusal. Nothing is invented, and this does not change the Big Ideas Score.</p>
    <form action="/ask" method="get" className="stack" role="search">
      <input type="hidden" name="slug" value={i.slug} />
      <label htmlFor="ask-q">Question about the stored sources</label>
      <input id="ask-q" name="q" type="text" maxLength={500} placeholder="A name or a figure that should already be in a quotation" />
      <button className="btn">Ask the sources</button>
    </form>
    <h2>Downsides</h2>
    <p className="small muted">Harms and negative effects, from official, primary or labelled secondary sources. Shown for balance; they are not part of the Big Ideas Score.</p>
    {downsides.length ? <TableWrap label="Downsides"><table><caption>Downsides</caption><thead><tr><th>Downside</th><th>Source</th><th>Checked on</th></tr></thead><tbody>
      {downsides.map((f) => <tr key={f.id}><td>{f.field}{f.value ? <>: <strong>{f.value}</strong> {f.unit}</> : null}</td>
        <td><SourceLink f={f} />{f.sourceNote ? <span className="small muted src-note">{f.sourceNote}</span> : null}</td><td>{fmt(f.checkedOn)}</td></tr>)}
    </tbody></table></TableWrap> : <Empty>No sourced downsides recorded yet.</Empty>}
    {pu && <><h2 id="pending-facts">Facts awaiting confirmation <span className="tag draft">Staff only</span></h2>
      <p className="small muted">{`${pending.length} unconfirmed. Open each source, check the wording and figure match exactly, then confirm. Your name, the time and your note are recorded in the moderation log. Official, primary and secondary sources can be confirmed (secondary facts show publicly with a Secondary source label); leads stay staff-only. This idea cannot be published while any official, primary or secondary fact is unconfirmed.`}</p>
      {pending.length ? <TableWrap label="Facts awaiting confirmation"><table><caption>Facts awaiting confirmation</caption><thead><tr><th>Fact</th><th>Supports</th><th>Source</th><th>Confirm</th></tr></thead><tbody>
        {pending.map((f) => <tr key={f.id}><td>{f.field}: <strong>{f.value}</strong>{f.kind === 'downside' && <> <span className="tag">Downside</span></>}</td><td>{f.supports || '—'}</td>
          <td><SourceLink f={f} />{f.sourceNote ? <span className="small muted src-note">{f.sourceNote}</span> : null}</td>
          <td>{!['official', 'primary', 'secondary'].includes(f.sourceType) ? <span className="small muted">Staff only: leads cannot be confirmed. Find an official, primary or secondary source.</span> : <form method="post" action="/actions/confirm-fact" className="confirm-fact"><input type="hidden" name="id" value={f.id} /><input type="hidden" name="back" value={`/idea/${i.slug}?preview=1#pending-facts`} />
            <label className="sr-only" htmlFor={`cn-${f.id}`}>Note for fact {f.id}</label><input id={`cn-${f.id}`} name="note" placeholder="Note (optional)" maxLength={300} />
            <button className="btn small-btn">Confirm</button></form>}</td></tr>)}
      </tbody></table></TableWrap> : <Empty>All facts confirmed.</Empty>}</>}
    {isDraft && <><h2>Research leads <span className="tag draft">Staff only</span></h2>
      <p className="small muted">Leads are pointers (often Wikipedia), not evidence. They are never shown publicly.</p>
      {leads.length ? <TableWrap label="Research leads"><table><caption>Research leads</caption><thead><tr><th>Lead</th><th>Outcome</th><th>Checked against</th><th>Checked on</th></tr></thead><tbody>
        {leads.map((l) => <tr key={l.id}><td>{l.url ? <a href={l.url} rel="nofollow noopener" target="_blank">{l.note}</a> : l.note}</td><td><span className={`tag ${l.outcome === 'contradicted' ? 'draft' : ''}`}>{l.outcome}</span></td><td className="small">{l.checkedAgainst}</td><td>{l.checkedOn ? fmt(l.checkedOn) : '—'}</td></tr>)}
      </tbody></table></TableWrap> : <Empty>No leads.</Empty>}</>}
    <h2 id="built-on">Built on</h2>
    <p className="small muted">How this idea connects to earlier and later ideas. Only links with a source we have checked are shown.</p>
    {treeRows.length ? <><ul className="family">{treeRows.map((r) => { const o = byId.get(String(r.other))!; return <li key={r.link.id}>
      <strong>{r.label}</strong> <Link href={`/idea/${o.slug}`}>{o.title}</Link>{r.link.note ? ` — ${r.link.note}` : ''}
      <span className="small"> (<a href={r.link.sourceUrl!} rel="nofollow noopener" target="_blank">{r.link.sourceTitle || 'source'}</a>, checked {fmt(r.link.checkedOn!)})</span></li> })}</ul>
      <FamilyGraph nodes={gNodes} edges={gEdges} /></> : <Empty>No sourced links to other ideas yet.</Empty>}
    <h2 id="for-against">For and against</h2>
    <p className="small muted">Sourced points come from checked official, primary or labelled secondary sources. Points marked Opinion are members’ views, approved by a moderator; they are not facts and do not affect any score.</p>
    <div className="fa">
      <section className="fa-col" aria-labelledby="fa-for"><h3 id="fa-for">For</h3>
        {fa.for.length ? <ul className="fa-list">{fa.for.map((a: any) => <li key={a.id}>
          {a.kind === 'sourced' ? <><span className="tag">Sourced</span> {a.text} <span className="small">(<a href={a.fact?.sourceUrl || a.sourceUrl} rel="nofollow noopener" target="_blank">{a.sourceTitle || a.fact?.sourceType || 'source'}</a>{a.checkedOn ? `, checked ${fmt(a.checkedOn)}` : ''})</span></>
            : <><span className="tag opinion">Opinion</span> {a.text} <span className="small muted">{`by ${who(a)}`}</span></>}
          {a.kind === 'opinion' && !locked && <ReportButton botCheck={!me && siteConfig.turnstileEnabled} target="arguments" id={a.id} />}</li>)}</ul> : <Empty>No points yet.</Empty>}</section>
      <section className="fa-col" aria-labelledby="fa-against"><h3 id="fa-against">Against</h3>
        {fa.against.length ? <ul className="fa-list">{fa.against.map((a: any) => <li key={a.id}>
          {a.kind === 'sourced' ? <><span className="tag">Sourced</span> {a.text} <span className="small">(<a href={a.fact?.sourceUrl || a.sourceUrl} rel="nofollow noopener" target="_blank">{a.sourceTitle || a.fact?.sourceType || 'source'}</a>{a.checkedOn ? `, checked ${fmt(a.checkedOn)}` : ''})</span></>
            : <><span className="tag opinion">Opinion</span> {a.text} <span className="small muted">{`by ${who(a)}`}</span></>}
          {a.kind === 'opinion' && !locked && <ReportButton botCheck={!me && siteConfig.turnstileEnabled} target="arguments" id={a.id} />}</li>)}</ul> : <Empty>No points yet.</Empty>}</section>
    </div>
    {!locked && <ArgumentForm ideaId={i.id} signedIn={!!me} />}
    {hist.length > 0 && <><h2>Score history</h2>
      <p className="small muted">Every recalculation is kept. “Why it moved” is worked out from the stored inputs, not written by hand.</p>
      <TableWrap label="Score history"><table><caption>Score history</caption><thead><tr><th>Date</th><th>Method</th><th>Score</th><th>Change</th><th>Why it moved</th></tr></thead><tbody>
        {hist.map((h, n) => <tr key={n}><td>{h.date ? fmt(h.date) : '—'}</td><td>{h.version ? <Link href={methodPath(h.version)}>v{h.version}</Link> : '—'}</td><td>{h.score ?? `${h.low}–${h.high}`}</td>
          <td>{h.delta == null ? '—' : h.delta > 0 ? `+${h.delta}` : h.delta}</td><td className="small">{h.why.join('; ')}</td></tr>)}
      </tbody></table></TableWrap></>}
    <h2>Cite or link to this page</h2>
    <details className="cite"><summary>Show citation and link snippet</summary>
      <p className="small muted">The snippet is a plain text link. It has no image, script or tracking pixel, and it freezes the score and date shown today.{i.isExample && ' This is an EXAMPLE page; do not cite it.'}</p>
      <CopyBox id="cite-apa" label="APA-style citation" text={cite.apa} />
      <CopyBox id="cite-bib" label="BibTeX" text={cite.bibtex} />
      {badge && <CopyBox id="cite-badge" label="Link snippet (HTML)" text={badge} />}
    </details>
    <h2>Comments <span className="tag opinion">Opinion</span></h2>
    {top.length ? <ul className="comments">{top.map((c) => <li key={c.id}>
        <p className="small muted">{who(c)} · {fmt(c.createdAt)}</p><p>{c.body}</p>
        {!locked && <div className="row"><ReportButton botCheck={!me && siteConfig.turnstileEnabled} target="comments" id={c.id} /><details className="reply"><summary className="btn small-btn ghost">Reply</summary><CommentForm ideaId={i.id} parentId={c.id} signedIn={!!me} /></details></div>}
        {replies(c.id).length > 0 && <ul className="comments">{replies(c.id).map((r) => <li key={r.id}><p className="small muted">{who(r)} · {fmt(r.createdAt)}</p><p>{r.body}</p>{!locked && <ReportButton botCheck={!me && siteConfig.turnstileEnabled} target="comments" id={r.id} />}</li>)}</ul>}
      </li>)}</ul> : <Empty>No comments yet.</Empty>}
    {pf ? <p className="small muted">Comments, reports and For / Against points are turned off in portfolio mode.</p> : isDraft ? <p className="small muted">Comments, reports and For / Against points are switched off in draft preview. They open when the idea is published.</p> : <>
    <CommentForm ideaId={i.id} signedIn={!!me} />
    <ReportButton botCheck={!me && siteConfig.turnstileEnabled} target="ideas" id={i.id} label="Report this idea" /></>}
    {i.submission && !locked && <ReportButton botCheck={!me && siteConfig.turnstileEnabled} target="submissions" id={i.submission?.id ?? i.submission} label="Report this submission" />}
  </article>)
}
