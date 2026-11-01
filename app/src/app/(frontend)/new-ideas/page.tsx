import { pageMeta } from '@/lib/seo'
import { Breadcrumbs } from '../seo-ui'
import Link from 'next/link'
import { peoples, publishedIdeas, sortPeoples } from '@/lib/data'
import PeoplesBadge from '../PeoplesBadge'
import { Empty, IdeaRow } from '../components'
export const dynamic = 'force-dynamic'
export const metadata = pageMeta({ path: '/new-ideas', title: 'New Ideas from members', description: 'New ideas submitted by members, ranked by People’s votes only. They are not scored until they have verifiable impact facts.' })
export default async function NewIdeas() {
  const ideas = (await publishedIdeas({ type: { equals: 'user_submitted' } })) as any[]
  const pm = await peoples(ideas.map((i) => i.id)); sortPeoples(ideas, pm)
  return (<>
    <span className="tag opinion">Votes only</span>
    <Breadcrumbs crumbs={[{ name: 'New Ideas' }]} here='/new-ideas' /><h1>New Ideas</h1>
    <p className="lede">Ideas submitted by members and approved by a moderator. They have no track record yet, so they are ranked by People’s votes only and never mixed into the scored list.</p>
    <p><Link className="btn" href="/submit">Submit an idea</Link></p>
    {ideas.length ? <ol className="rank">{ideas.map((i) => <IdeaRow key={i.id} idea={i} right={<PeoplesBadge p={pm.get(String(i.id))} />} />)}</ol> : <Empty>No new ideas yet.</Empty>}
  </>)
}
