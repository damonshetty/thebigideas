import { splitFacts } from '@/lib/facts'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { db } from '@/lib/payload'
import { currentUser, peoples, scoreFor } from '@/lib/data'
import { siteConfig } from '@/lib/siteConfig'
import PeoplesBadge from '../../PeoplesBadge'
import ReportButton from '../../ReportButton'
import CommentForm from './CommentForm'
import { DraftMethodBanner, Empty, ExampleBanner, isProvisional } from '../../components'
import VoteButton from './VoteButton'
export const dynamic = 'force-dynamic'
async function get(slug: string) {
  const p = await db()
  return (await p.find({ collection: 'ideas', where: { slug: { equals: slug } }, limit: 1, depth: 1, overrideAccess: false })).docs[0] as any
}
export async function generateMetadata({ params }: any) {
  const i = await get((await params).slug); return { title: i ? i.title.slice(0, 40) : 'Idea' }
}
const fmt = (d: string) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
export default async function Idea({ params }: any) {
  const i = await get((await params).slug); if (!i) notFound()
  const p = await db()
  const isNew = i.type === 'user_submitted'
  const all = (await p.find({ collection: 'facts', where: { and: [{ idea: { equals: i.id } }, { status: { equals: 'confirmed' } }] }, limit: 200, overrideAccess: false })).docs as any[]
  const { facts, downsides } = splitFacts(all)
  const comments = (await p.find({ collection: 'comments', where: { idea: { equals: i.id } }, limit: 100, overrideAccess: false, sort: 'createdAt' })).docs as any[]
  const s = isNew ? null : await scoreFor(i.id)
  const pr = (await peoples([i.id])).get(String(i.id))!
  const me = await currentUser()
  const top = comments.filter((c) => !c.parent), replies = (id: any) => comments.filter((c) => (c.parent?.id ?? c.parent) === id)
  return (<article>
    <p className="small"><Link href="/">Home</Link>{i.categories?.[0] && <> / <Link href={`/category/${i.categories[0].slug}`}>{i.categories[0].name}</Link></>}</p>
    {i.isExample && <ExampleBanner />}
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
          <p className="small muted">Range {s.calc.low}–{s.calc.high} (wider when data is missing). Method <Link href="/method">v{s.method.version}</Link>.</p>
          <table><thead><tr><th>Criterion</th><th>Weight</th><th>Sub-score</th></tr></thead><tbody>
            {s.method.criteria.map((c: any) => { const v = s.doc.subScores?.find((x: any) => x.key === c.key)?.value
              return <tr key={c.key}><td>{c.label}</td><td>{c.weight}%</td><td>{v ?? <span className="muted">Missing</span>}</td></tr> })}
          </tbody></table></>
        : <p className="muted">Not yet scored.</p>}
      </section>
      <section className="card" aria-labelledby="pr">
        <span className="tag opinion">Opinion</span>
        <h2 id="pr" style={{ marginTop: 10, fontSize: 22 }}>People’s rank</h2>
        <p><PeoplesBadge p={pr} /></p>
        <p className="small muted">Votes fade with age and never change the Big Ideas Score. Shown after {siteConfig.minBallots} ballots.</p>
        <VoteButton ideaId={i.id} signedIn={!!me} />
      </section>
    </div>
    <h2>Sourced facts</h2>
    {facts.length ? <table><thead><tr><th>Fact</th><th>Supports</th><th>Source</th><th>Checked on</th></tr></thead><tbody>
      {facts.map((f) => <tr key={f.id}><td>{f.field}: <strong>{f.value}</strong> {f.unit}</td><td>{f.supports ?? '—'}</td>
        <td><a href={f.sourceUrl} rel="nofollow noopener" target="_blank">{f.sourceType} source</a></td><td>{fmt(f.checkedOn)}</td></tr>)}
    </tbody></table> : <Empty>No confirmed facts yet. Only facts confirmed from official or primary sources appear here.</Empty>}
    <h2>Downsides</h2>
    <p className="small muted">Harms and negative effects, from official or primary sources. Shown for balance; they are not part of the Big Ideas Score.</p>
    {downsides.length ? <table><thead><tr><th>Downside</th><th>Source</th><th>Checked on</th></tr></thead><tbody>
      {downsides.map((f) => <tr key={f.id}><td>{f.field}{f.value ? <>: <strong>{f.value}</strong> {f.unit}</> : null}</td>
        <td><a href={f.sourceUrl} rel="nofollow noopener" target="_blank">{f.sourceType} source</a></td><td>{fmt(f.checkedOn)}</td></tr>)}
    </tbody></table> : <Empty>No sourced downsides recorded yet.</Empty>}
    <h2>Comments <span className="tag opinion">Opinion</span></h2>
    {top.length ? <ul className="comments">{top.map((c) => <li key={c.id}>
        <p className="small muted">{c.authorName || 'Member'} · {fmt(c.createdAt)}</p><p>{c.body}</p>
        <div className="row"><ReportButton botCheck={!me && siteConfig.turnstileEnabled} target="comments" id={c.id} /><details className="report"><summary>Reply</summary><CommentForm ideaId={i.id} parentId={c.id} signedIn={!!me} /></details></div>
        {replies(c.id).length > 0 && <ul className="comments">{replies(c.id).map((r) => <li key={r.id}><p className="small muted">{r.authorName || 'Member'} · {fmt(r.createdAt)}</p><p>{r.body}</p><ReportButton botCheck={!me && siteConfig.turnstileEnabled} target="comments" id={r.id} /></li>)}</ul>}
      </li>)}</ul> : <Empty>No comments yet.</Empty>}
    <CommentForm ideaId={i.id} signedIn={!!me} />
    <ReportButton botCheck={!me && siteConfig.turnstileEnabled} target="ideas" id={i.id} label="Report this idea" />
    {i.submission && <ReportButton botCheck={!me && siteConfig.turnstileEnabled} target="submissions" id={i.submission?.id ?? i.submission} label="Report this submission" />}
  </article>)
}
