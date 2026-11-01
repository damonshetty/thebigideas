import Link from 'next/link'
import { pageMeta } from '@/lib/seo'
import { Breadcrumbs } from '../seo-ui'
import { currentMethod, peoples, publishedIdeas, rankable, scoreFor } from '@/lib/data'
import { rankBy, underrated } from '@/lib/compare'
import { methodPath } from '@/lib/methodVersion'
import { siteConfig } from '@/lib/siteConfig'
import { Empty, methodLabel } from '../components'
export const dynamic = 'force-dynamic'
export const metadata = pageMeta({ path: '/score-vs-crowd', title: 'Score vs crowd', description: 'The top 50 ideas by the evidence-based Big Ideas Score next to the top 50 by the People’s rank (opinion), and the ideas the crowd rates lower than the evidence.' })
const TOP = 50
export default async function ScoreVsCrowd() {
  // Real ideas only: EXAMPLE ideas are left out of both lists so the comparison is never padded with placeholders.
  const ideas = ((await publishedIdeas({ type: { not_equals: 'user_submitted' } })) as any[]).filter((i) => !i.isExample)
  const byId = new Map(ideas.map((i) => [String(i.id), i]))
  const scored = (await Promise.all(ideas.map(async (i) => ({ i, s: await scoreFor(i.id) })))).filter(rankable).filter((r) => !r.s!.doc.isExample)
  const pm = await peoples(ideas.map((i) => i.id))
  const crowd = ideas.map((i) => ({ i, p: pm.get(String(i.id)) })).filter((x) => x.p?.shown)
  const scoreRank = rankBy(scored, (r) => String(r.i.id), (r) => r.s!.calc.low)
  const crowdRank = rankBy(crowd, (x) => String(x.i.id), (x) => x.p!.weighted)
  const under = underrated(scoreRank, crowdRank)
  const m: any = await currentMethod()
  const title = (id: string) => { const i = byId.get(id); return <Link href={`/idea/${i.slug}`}>{i.title}</Link> }
  const scoreOf = new Map(scored.map((r) => [String(r.i.id), r.s!.calc]))
  return (<>
    <Breadcrumbs crumbs={[{ name: 'Score vs crowd' }]} here='/score-vs-crowd' /><h1>Score vs crowd</h1>
    <p className="lede">The evidence-based Big Ideas Score next to the People’s rank. The People’s rank is <strong>opinion</strong>: it never feeds into the Score.</p>
    <p className="small muted">Score ranked by <Link href={m ? methodPath(m.version) : '/method'}>method {m ? `v${m.version}` : ''}</Link>{m ? ` (${methodLabel(m.status)})` : ''}, using the low end of each score’s range. An idea joins the People’s rank once it has {siteConfig.minBallots} ballots. Example (placeholder) ideas are left out of both lists.</p>
    <div className="vs-grid">
      <section aria-labelledby="h-score"><h2 id="h-score">Big Ideas Score: top {TOP}</h2>
        {scoreRank.length ? <ol className="vs-list">{scoreRank.slice(0, TOP).map((r) => { const c = scoreOf.get(r.id)!; return <li key={r.id} value={r.rank}>{title(r.id)} <span className="small muted">{c.total ?? `${c.low}–${c.high}`}</span></li> })}</ol>
          : <Empty>No real ideas have a published score yet.</Empty>}
      </section>
      <section aria-labelledby="h-crowd"><h2 id="h-crowd">People’s rank: top {TOP} <span className="tag opinion">Opinion</span></h2>
        {crowdRank.length ? <ol className="vs-list">{crowdRank.slice(0, TOP).map((r) => <li key={r.id} value={r.rank}>{title(r.id)} <span className="small muted">{pm.get(r.id)!.ballots} ballots</span></li>)}</ol>
          : <Empty>No idea has enough ballots for a People’s rank yet.</Empty>}
      </section>
    </div>
    <h2 id="underrated">Underrated by the crowd</h2>
    <p className="small muted">Ideas in both lists that the crowd ranks at least 3 places lower than the evidence does.</p>
    {under.length ? <div className="table-scroll" role="region" aria-label="Underrated ideas" tabIndex={0}><table><caption>Ideas the crowd ranks lower than the Score</caption>
      <thead><tr><th scope="col">Idea</th><th scope="col">Score rank</th><th scope="col">People’s rank (opinion)</th><th scope="col">Places lower</th></tr></thead>
      <tbody>{under.map((u) => <tr key={u.id}><th scope="row">{title(u.id)}</th><td>{u.scoreRank}</td><td>{u.crowdRank}</td><td>{u.gap}</td></tr>)}</tbody></table></div>
      : <Empty>{scoreRank.length && crowdRank.length ? 'No idea is ranked much lower by the crowd than by the Score right now.' : 'Nothing to compare yet: this needs ideas with both a published score and enough ballots.'}</Empty>}
  </>)
}
