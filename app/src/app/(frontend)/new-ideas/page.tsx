import Link from 'next/link'
import { publishedIdeas, voteCounts } from '@/lib/data'
import { Empty, IdeaRow } from '../components'
export const dynamic = 'force-dynamic'
export const metadata = { title: 'New Ideas from members' }
export default async function NewIdeas() {
  const ideas = (await publishedIdeas({ type: { equals: 'user_submitted' } })) as any[]
  const v = await voteCounts(ideas.map((i) => i.id))
  ideas.sort((a, b) => (v.get(String(b.id)) ?? 0) - (v.get(String(a.id)) ?? 0))
  return (<>
    <span className="tag opinion">Votes only</span>
    <h1>New Ideas</h1>
    <p className="lede">Ideas submitted by members and approved by a moderator. They have no track record yet, so they are ranked by People’s votes only and never mixed into the scored list.</p>
    <p><Link className="btn" href="/submit">Submit an idea</Link></p>
    {ideas.length ? <ol className="rank">{ideas.map((i) => <IdeaRow key={i.id} idea={i} right={<span className="muted small">{v.get(String(i.id)) ?? 0} votes</span>} />)}</ol> : <Empty>No new ideas yet.</Empty>}
  </>)
}
