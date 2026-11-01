import Link from 'next/link'
import { notFound } from 'next/navigation'
import { pageMeta } from '@/lib/seo'
import { db } from '@/lib/payload'
import { publishedIdeas } from '@/lib/data'
import { whoInvented, whoInventedIndexable, whoInventedTitle } from '@/lib/whoInvented'
import { clip } from '@/lib/seo'
import { Breadcrumbs } from '../../seo-ui'
import { Empty, ExampleBanner } from '../../components'
export const dynamic = 'force-dynamic'
const find = async (slug: string) => ((await publishedIdeas({ and: [{ slug: { equals: slug } }, { type: { not_equals: 'user_submitted' } }] })) as any[])[0]
const fmt = (d: string) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
export async function generateMetadata({ params }: any) {
  const { slug } = await params; const i = await find(slug)
  if (!i) return pageMeta({ path: '/ranking', title: 'Not found', description: 'This idea does not exist or is not published.', alwaysNoindex: true })
  // Noindex until there is at least one sourced credit (and never for EXAMPLE ideas); the sitemap uses the same rule.
  return pageMeta({ path: `/who-invented/${i.slug}`, title: whoInventedTitle(i.title), description: `Who is credited with ${clip(i.title, 60)}, from sourced credits and staff-confirmed facts only.`, alwaysNoindex: !whoInventedIndexable(i) })
}
export default async function WhoInvented({ params }: any) {
  const { slug } = await params
  const i = await find(slug)
  if (!i) notFound()
  const p = await db()
  // Confirmed, sourced facts only (public access rules apply too); whoInvented() filters again.
  const raw = (await p.find({ collection: 'facts', where: { and: [{ idea: { equals: i.id } }, { status: { equals: 'confirmed' } }, { sourceType: { in: ['official', 'primary', 'secondary'] } }] }, limit: 200, depth: 0, overrideAccess: false })).docs as any[]
  const v = whoInvented(i, raw)
  const c = v.credits
  return (<div className="prose" style={{ maxWidth: 860 }}>
    <Breadcrumbs crumbs={[{ name: clip(i.title, 40), path: `/idea/${i.slug}` }, { name: 'Who invented it?' }]} here={`/who-invented/${i.slug}`} />
    {i.isExample && <ExampleBanner />}
    <h1 className="wrap-long">Who invented {i.title}?</h1>
    <h2>Credit {c.kind === 'shared' && <span className="tag">Shared credit</span>}{c.kind === 'disputed' && <span className="tag draft">Disputed</span>}</h2>
    {c.list.length ? <>
      <p className="small muted">{c.kind === 'disputed' ? 'Sources disagree about who should be credited. We list each sourced claim and do not pick a side.' : c.kind === 'shared' ? 'Sources credit more than one originator. Listed in no order of importance.' : 'Credited by the source below.'}</p>
      <ul className="credits">{c.list.map((x: any, n: number) => <li key={n}><strong>{x.name}</strong>{x.role && <span className="muted small"> · {x.role}</span>}
        {x.contribution && <p className="small" style={{ margin: '2px 0' }}>{x.contribution}</p>}
        <p className="small muted" style={{ margin: 0 }}>Source: <a href={x.sourceUrl} rel="nofollow noopener" target="_blank">{x.sourceTitle || 'source'}<span className="sr-only"> (opens in a new tab)</span></a>{x.checkedOn && <> · checked {fmt(x.checkedOn)}</>}</p></li>)}</ul></>
      : <Empty>Our sources do not name an originator yet, so we do not name one.</Empty>}
    <h2>Sourced facts</h2>
    {v.facts.length ? <div className="table-scroll" role="region" aria-label="Sourced facts" tabIndex={0}><table><caption>{`Confirmed facts about ${i.title}`}</caption>
      <thead><tr><th scope="col">Fact</th><th scope="col">Source</th><th scope="col">Checked</th></tr></thead>
      <tbody>{v.facts.map((f) => <tr key={f.id}><td>{f.field}: <strong>{f.value}</strong> {f.unit}</td><td><a href={f.sourceUrl} rel="nofollow noopener" target="_blank">{f.sourceTitle || 'source'}<span className="sr-only"> (opens in a new tab)</span></a>{f.sourceType === 'secondary' && <span className="tag secondary"> Secondary source</span>}</td><td>{fmt(f.checkedOn)}</td></tr>)}</tbody></table></div>
      : <Empty>No confirmed facts yet.</Empty>}
    <p className="small muted">Only credits with a source link and facts confirmed by staff are shown. Dates appear only as sourced facts. See <Link href={`/idea/${i.slug}`}>the full {i.title} page</Link> and <Link href="/method">how we check sources</Link>.</p>
  </div>)
}
