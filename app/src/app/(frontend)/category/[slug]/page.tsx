import { notFound } from 'next/navigation'
import Link from 'next/link'
import { pageMeta } from '@/lib/seo'
import { Breadcrumbs } from '../../seo-ui'
import { db } from '@/lib/payload'
import { factStats, peoples, publishedIdeas, scoreFor } from '@/lib/data'
import { confidence, timeline } from '@/lib/insights'
import TimelineChart from './TimelineChart'
import PeoplesBadge from '../../PeoplesBadge'
import { ConfidenceMeter, Empty, IdeaRow } from '../../components'
export const dynamic = 'force-dynamic'
async function get(slug: string) {
  const p = await db()
  return (await p.find({ collection: 'categories', where: { slug: { equals: slug } }, limit: 1, overrideAccess: false })).docs[0] as any
}
export async function generateMetadata({ params }: any) {
  const c = await get((await params).slug); if (!c) return { title: 'Category' }
  return pageMeta({ path: `/category/${c.slug}`, title: c.name.slice(0, 40), description: c.description || `${c.name}: ideas in this category on The Big Ideas, ${c.kind === 'new-ideas' ? 'ranked by People’s votes only' : 'ranked by the evidence-based Big Ideas Score'}.` })
}
export default async function Cat({ params }: any) {
  const c = await get((await params).slug); if (!c) notFound()
  const ideas = await publishedIdeas({ categories: { in: [c.id] } })
  const isNew = c.kind === 'new-ideas'
  const rows = await Promise.all(ideas.map(async (i: any) => ({ i, s: isNew ? null : await scoreFor(i.id) })))
  const pm = await peoples(ideas.map((i: any) => i.id))
  rows.sort((a, b) => isNew ? (pm.get(String(b.i.id))!.weighted - pm.get(String(a.i.id))!.weighted) : (b.s?.calc.low ?? -1) - (a.s?.calc.low ?? -1))
  const fs = await factStats(ideas.map((i: any) => i.id))
  const tl = timeline(ideas as any[])
  return (<>
    <Breadcrumbs crumbs={[{ name: c.name }]} here={`/category/${c.slug}`} />
    <h1>{c.name}</h1>{c.description && <p className="lede">{c.description}</p>}
    <p>{isNew ? <span className="tag opinion">Ranked by People’s votes only</span> : <span className="tag">Ranked by Big Ideas Score</span>}</p>
    {rows.length ? <ol className="rank">{rows.map(({ i, s }) => <IdeaRow key={i.id} idea={i} right={
      isNew ? <PeoplesBadge p={pm.get(String(i.id))} />
      : <span className="small" style={{ textAlign: 'right' }}>{s ? <><strong>{s.calc.total ?? `${s.calc.low}–${s.calc.high}`}</strong><br /><ConfidenceMeter compact c={confidence(s.calc, fs.get(String(i.id))?.n ?? 0)} />{s.doc.isExample && <><br /><span className="tag example">Example</span></>}</> : <span className="muted">Not yet scored</span>}</span>} />)}</ol>
      : <Empty>No published ideas in this category yet.</Empty>}
    {tl.length > 0 && <section aria-labelledby="tl-h"><h2 id="tl-h">Timeline</h2>
      <p className="small muted">By recorded origin date. “c.” means the source gives an approximate date. Ideas without a sourced date are left out.</p>
      <ol className="timeline">{tl.map((t: any) => <li key={t.i.id}><span className="tl-y">{t.label}</span> <Link href={`/idea/${t.i.slug}`}>{t.i.title}</Link></li>)}</ol>
      {tl.length > 1 && <TimelineChart points={tl.map((t: any) => ({ year: t.year, label: t.label, title: t.i.title }))} />}
    </section>}
  </>)
}
