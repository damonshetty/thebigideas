import Link from 'next/link'
import { pageMeta } from '@/lib/seo'
import { Breadcrumbs } from '../seo-ui'
import { peoples, publishedIdeas, sortPeoples } from '@/lib/data'
import { siteConfig } from '@/lib/siteConfig'
import { Empty, IdeaRow } from '../components'
import PeoplesBadge from '../PeoplesBadge'
export const dynamic = 'force-dynamic'
export const metadata = pageMeta({ path: '/peoples-rank', title: 'People’s rank (opinion)', description: 'The People’s rank: ideas ordered by members’ votes. It is opinion, kept separate from the evidence-based Big Ideas Score.' })
export default async function PR() {
  const ideas = (await publishedIdeas({ type: { not_equals: 'user_submitted' } })) as any[]
  const pm = await peoples(ideas.map((i) => i.id)); sortPeoples(ideas, pm)
  return (<>
    <span className="tag opinion">Opinion</span>
    <Breadcrumbs crumbs={[{ name: 'People’s rank' }]} here='/peoples-rank' /><h1>People’s rank</h1>
    <p className="lede">How signed-in members vote. This is opinion, kept fully separate from the Big Ideas Score. <Link href="/score-vs-crowd">See score vs crowd</Link>.</p>
    <p className="small muted">Votes fade with age (a vote counts half after {siteConfig.voteHalfLifeDays} days). An idea’s People’s rank shows once it has {siteConfig.minBallots} ballots. Votes only count from accounts at least {siteConfig.minAccountAgeHours} hours old.</p>
    {ideas.length ? <ol className="rank">{ideas.map((i) => <IdeaRow key={i.id} idea={i} right={<PeoplesBadge p={pm.get(String(i.id))} />} />)}</ol> : <Empty>No ideas yet.</Empty>}
  </>)
}
