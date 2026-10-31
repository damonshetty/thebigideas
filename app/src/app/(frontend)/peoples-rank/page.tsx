import { publishedIdeas, voteCounts } from '@/lib/data'
import { Empty, IdeaRow } from '../components'
export const dynamic = 'force-dynamic'
export const metadata = { title: 'People’s rank (opinion)' }
export default async function PR() {
  const ideas = (await publishedIdeas({ type: { not_equals: 'user_submitted' } })) as any[]
  const v = await voteCounts(ideas.map((i) => i.id))
  ideas.sort((a, b) => (v.get(String(b.id)) ?? 0) - (v.get(String(a.id)) ?? 0))
  return (<>
    <span className="tag opinion">Opinion</span>
    <h1>People’s rank</h1>
    <p className="lede">How signed-in members vote. This is opinion, kept fully separate from the Big Ideas Score.</p>
    {ideas.length ? <ol className="rank">{ideas.map((i) => <IdeaRow key={i.id} idea={i} right={<span className="muted small">{v.get(String(i.id)) ?? 0} votes</span>} />)}</ol> : <Empty>No ideas yet.</Empty>}
  </>)
}
