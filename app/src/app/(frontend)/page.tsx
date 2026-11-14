import { methodPath } from '@/lib/methodVersion'
import Link from 'next/link'
import { pageMeta, websiteLd, organizationLd } from '@/lib/seo'
import { JsonLd } from './seo-ui'
import { currentMethod, factStats, liveCategories, peoples, publishedIdeas, sortPeoples, topScored } from '@/lib/data'
import { confidence } from '@/lib/insights'
import PeoplesBadge from './PeoplesBadge'
import { ConfidenceMeter, Empty, IdeaRow, methodLabel } from './components'
import { portfolioMode } from '@/lib/portfolio'
export const dynamic = 'force-dynamic'
export const metadata = pageMeta({ path: '/', title: { absolute: 'The Big Ideas: the best ideas, ranked' }, description: 'The best ideas humanity has had, ranked on evidence: a published, versioned scoring method built on sourced, staff-checked facts, with a separate People’s rank.' })
export default async function Home() {
  const cats = await liveCategories()
  const scored = cats.filter((c: any) => c.kind === 'scored')
  const newCat = cats.find((c: any) => c.kind === 'new-ideas')
  const fresh = newCat ? await publishedIdeas({ type: { equals: 'user_submitted' } }) : []
  const pm = await peoples(fresh.map((i: any) => i.id)); sortPeoples(fresh, pm)
  const top = await topScored(10)
  const fs = await factStats(top.map((r) => r.i.id))
  const mv: any = await currentMethod()
  return (<>
    <JsonLd data={websiteLd()} /><JsonLd data={organizationLd()} />
    <section className="hero">
      <span className="tag">Preview</span>
      <h1>The best ideas humanity has had, ranked on evidence.</h1>
      <p className="lede">Every Big Ideas Score comes from a published, versioned method and sourced facts with checked-on dates. The People’s rank is kept separate, and always labelled opinion.</p>
      <p className="cta-row"><Link className="btn" href="/ranking">See the ranking</Link> <Link className="btn ghost" href="/method">How we score</Link></p>
      <form role="search" action="/search" className="searchbar"><label htmlFor="hq" className="sr-only">Search ideas</label>
        <input id="hq" name="q" type="search" placeholder="Search ideas, nicknames, rough spellings" maxLength={80} /><button className="btn">Search</button></form>
    </section>
    <h2>{`Top ${top.length || 10} by Big Ideas Score`}</h2>
    {mv && <p className="small muted">Method <Link href={methodPath(mv.version)}>v{mv.version}</Link> ({methodLabel(mv.status)}). Confidence shows how much of the score rests on sourced data.</p>}
    {top.length ? <ol className="rank">{top.map(({ i, s }) => <IdeaRow key={i.id} idea={i} right={<span className="small" style={{ textAlign: 'right', minWidth: 130 }}>
        <strong className="mini-score">{s!.calc.total ?? `${s!.calc.low}–${s!.calc.high}`}</strong>{s!.doc.isExample && <> <span className="tag example">Example</span></>}<br />
        <ConfidenceMeter compact c={confidence(s!.calc, fs.get(String(i.id))?.n ?? 0)} />
        {i.categories?.[0]?.name && <><br /><span className="muted">{i.categories[0].name}</span></>}</span>} />)}</ol>
      : <><Empty>No scored ideas yet.</Empty><p className="small muted">First scores are being sourced and checked. <Link href="/method">How scoring works</Link></p></>}
    <p><Link href="/ranking">Full ranking</Link></p>
    <h2>Categories</h2>
    <p className="small"><Link href="/ranking">All categories and the full ranking</Link></p>
    {scored.length ? <div className="grid">{scored.map((c: any) => (
      <Link key={c.id} className="card" href={`/category/${c.slug}`}><h3>{c.name}</h3>{c.description && <p>{c.description}</p>}</Link>))}</div>
      : <Empty>No live categories yet. Add them in the admin panel.</Empty>}
    <div className="two" style={{ marginTop: 32 }}>
      <section className="card"><span className="tag">Big Ideas Score</span><h3 style={{ marginTop: 10 }}>Evidence first</h3>
        <p>Scores use only staff-confirmed facts from official or primary sources. Reliable secondary sources are shown with a clear label but do not count towards the Score. Where there is no sourced data we say so; we never guess.</p></section>
      <section className="card"><span className="tag opinion">Opinion</span><h3 style={{ marginTop: 10 }}>People’s rank</h3>
        <p>{portfolioMode() ? 'Voting is turned off in portfolio mode. ' : 'Signed-in members vote. '}Votes never change the Big Ideas Score. <Link href="/peoples-rank">See the People’s rank</Link>.</p></section>
    </div>
    <h2>New Ideas</h2>
    <p className="muted">Submitted by members, ranked by votes only. Not scored until there is verifiable impact.</p>
    {fresh.length ? <ol className="rank">{fresh.map((i: any) => <IdeaRow key={i.id} idea={i} right={<PeoplesBadge p={pm.get(String(i.id))} />} />)}</ol>
      : <Empty>No new ideas published yet.{portfolioMode() ? ' Submissions are turned off in portfolio mode.' : <> <Link href="/submit">Submit one</Link>.</>}</Empty>}
  </>)
}
