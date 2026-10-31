import { notFound } from 'next/navigation'
import Link from 'next/link'
import { db } from '@/lib/payload'
import { peoples, publishedIdeas, scoreFor } from '@/lib/data'
import PeoplesBadge from '../../PeoplesBadge'
import { Empty, IdeaRow } from '../../components'
export const dynamic = 'force-dynamic'
async function get(slug: string) {
  const p = await db()
  return (await p.find({ collection: 'categories', where: { slug: { equals: slug } }, limit: 1, overrideAccess: false })).docs[0] as any
}
export async function generateMetadata({ params }: any) {
  const c = await get((await params).slug); return { title: c ? c.name.slice(0, 40) : 'Category' }
}
export default async function Cat({ params }: any) {
  const c = await get((await params).slug); if (!c) notFound()
  const ideas = await publishedIdeas({ categories: { in: [c.id] } })
  const isNew = c.kind === 'new-ideas'
  const rows = await Promise.all(ideas.map(async (i: any) => ({ i, s: isNew ? null : await scoreFor(i.id) })))
  const pm = await peoples(ideas.map((i: any) => i.id))
  rows.sort((a, b) => isNew ? (pm.get(String(b.i.id))!.weighted - pm.get(String(a.i.id))!.weighted) : (b.s?.calc.low ?? -1) - (a.s?.calc.low ?? -1))
  return (<>
    <p className="small"><Link href="/">Home</Link> / {c.name}</p>
    <h1>{c.name}</h1>{c.description && <p className="lede">{c.description}</p>}
    <p>{isNew ? <span className="tag opinion">Ranked by People’s votes only</span> : <span className="tag">Ranked by Big Ideas Score</span>}</p>
    {rows.length ? <ol className="rank">{rows.map(({ i, s }) => <IdeaRow key={i.id} idea={i} right={
      isNew ? <PeoplesBadge p={pm.get(String(i.id))} />
      : <span className="small" style={{ textAlign: 'right' }}>{s ? <><strong>{s.calc.total ?? `${s.calc.low}–${s.calc.high}`}</strong>{s.doc.isExample && <><br /><span className="tag example">Example</span></>}</> : <span className="muted">Not yet scored</span>}</span>} />)}</ol>
      : <Empty>No published ideas in this category yet.</Empty>}
  </>)
}
