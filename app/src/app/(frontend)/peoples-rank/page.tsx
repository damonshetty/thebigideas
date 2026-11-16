import Link from 'next/link'
import { pageMeta } from '@/lib/seo'
import { Breadcrumbs, JsonLd } from '../seo-ui'
import { rankingItemListLd } from '@/lib/seo'
import { ballotsFor, currentMethod, howStats, peoples, publishedIdeas, sortPeoples } from '@/lib/data'
import { HowItWorks } from '../HowItWorks'
import { movers } from '@/lib/compare'
import { siteConfig } from '@/lib/siteConfig'
import { Empty, IdeaRow, TableWrap } from '../components'
import PeoplesBadge from '../PeoplesBadge'
import { portfolioMode } from '@/lib/portfolio'
export const dynamic = 'force-dynamic'
export const metadata = pageMeta({ path: '/peoples-rank', title: 'People’s rank (opinion)', description: 'The People’s rank: ideas ordered by members’ votes. It is opinion, kept separate from the evidence-based Big Ideas Score.' })
export default async function PR() {
  const ideas = (await publishedIdeas({ type: { not_equals: 'user_submitted' } })) as any[]
  const pm = await peoples(ideas.map((i) => i.id)); sortPeoples(ideas, pm)
  // Movers: rank change over 30 days, from real ballots only; only ideas shown in the People's rank both then and now.
  const mv = movers(await ballotsFor(ideas.map((i) => i.id)), { halfLifeDays: siteConfig.voteHalfLifeDays, minBallots: siteConfig.minBallots })
  const hs = await howStats(ideas.map((i) => i.id)); const m: any = await currentMethod()
  const byId = new Map(ideas.map((i) => [String(i.id), i]))
  return (<>
    <span className="tag opinion">Opinion</span>
    {portfolioMode() && <p className="small muted" role="note">Voting is turned off in portfolio mode, so the People’s rank is not being collected.</p>}
    {(() => { const ld = rankingItemListLd('People’s rank (opinion)', '/peoples-rank', ideas.filter((i) => pm.get(String(i.id))?.shown)); return ld ? <JsonLd data={ld} /> : null })()}
    <Breadcrumbs crumbs={[{ name: 'People’s rank' }]} here='/peoples-rank' /><h1>People’s rank</h1>
    <p className="lede">How signed-in members vote. This is opinion, kept fully separate from the Big Ideas Score. <Link href="/score-vs-crowd">See score vs crowd</Link>.</p>
    <p className="small muted">Votes fade with age (a vote counts half after {siteConfig.voteHalfLifeDays} days). An idea’s People’s rank shows once it has {siteConfig.minBallots} ballots. Votes only count from accounts at least {siteConfig.minAccountAgeHours} hours old.</p>
    <HowItWorks kind="peoples" method={m} confirmedFacts={hs.facts} dates={[hs.lastBallot]} ballots={hs.ballots} minBallots={siteConfig.minBallots} votingOff={portfolioMode()} />
    {ideas.length ? <ol className="rank">{ideas.map((i) => <IdeaRow key={i.id} idea={i} right={<PeoplesBadge p={pm.get(String(i.id))} />} />)}</ol> : <Empty>No ideas yet.</Empty>}
    <h2 id="movers">Movers in the last 30 days <span className="tag opinion">Opinion</span></h2>
    {mv.length ? <TableWrap label="People’s rank movers"><table><caption>People’s rank changes over 30 days</caption><thead><tr><th scope="col">Idea</th><th scope="col">30 days ago</th><th scope="col">Now</th><th scope="col">Change</th></tr></thead>
      <tbody>{mv.map((m) => { const i = byId.get(m.id)!; return <tr key={m.id}><th scope="row"><Link href={`/idea/${i.slug}`}>{i.title}</Link></th><td>{m.was}</td><td>{m.now}</td><td>{m.change > 0 ? `Up ${m.change}` : `Down ${-m.change}`}</td></tr> })}</tbody></table></TableWrap>
      : <Empty>No movers yet. An idea needs {siteConfig.minBallots} ballots both 30 days ago and now before its movement is shown.</Empty>}
  </>)
}
