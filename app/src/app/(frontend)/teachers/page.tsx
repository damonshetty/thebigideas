import { siteConfig } from '@/lib/siteConfig'
import Link from 'next/link'
import { pageMeta } from '@/lib/seo'
import { db } from '@/lib/payload'
import { Breadcrumbs } from '../seo-ui'
import { Empty, ExampleBanner } from '../components'
import { packCards } from '@/lib/teachers'
import PrintButton from './PrintButton'
export const dynamic = 'force-dynamic'
export const metadata = pageMeta({ path: '/teachers', title: 'Teachers’ pack: rank the inventions', description: 'A free printable classroom activity: pupils rank inventions, then compare their ranking with sourced facts. No sign-in needed.' })
export default async function Teachers() {
  const p = await db()
  // Public access rules (overrideAccess: false): only published ideas and confirmed, sourced facts are readable anyway.
  const ideas = (await p.find({ collection: 'ideas', where: { status: { equals: 'published' } }, depth: 0, limit: 200, overrideAccess: false })).docs as any[]
  const facts = ideas.length ? (await p.find({ collection: 'facts', where: { and: [{ idea: { in: ideas.map((i) => i.id) } }, { status: { equals: 'confirmed' } }] }, depth: 0, limit: 1000, overrideAccess: false })).docs as any[] : []
  const { cards, mode } = packCards(ideas, facts)
  return (<article className="teachers prose" style={{ maxWidth: 900 }}>
    <Breadcrumbs crumbs={[{ name: 'Teachers’ pack' }]} here='/teachers' />
    <h1>Rank the inventions: a classroom activity</h1>
    <p className="lede">Free to print and use. About 40 minutes, ages 11 and up.</p>
    <p><strong>No account is needed for this activity.</strong> Pupils do not sign up or vote. Voting in the People’s rank needs an account, and accounts are for people aged {siteConfig.minAge} or over (<Link href="/legal/young-people">young people’s guide</Link>).</p>
    <p className="no-print"><PrintButton /></p>
    {mode === 'example' && <ExampleBanner />}
    <h2>How it works</h2>
    <ol>
      <li>Print the cards and cut them out. Give one set to each group.</li>
      <li>Groups put the cards in order, from the idea they think changed the world most to least. They write down why.</li>
      <li>Groups read the sourced facts on each card and decide whether to change their order.</li>
      <li>Compare with the class, then with the <Link href="/ranking">Big Ideas Score</Link> (evidence) and the <Link href="/peoples-rank">People’s rank</Link> (opinion).</li>
    </ol>
    <h2>Discussion questions</h2>
    <ul>
      <li>What did your group mean by “changed the world”? How many people, how deeply, or for how long?</li>
      <li>Which fact made you change your mind, and why do you trust its source?</li>
      <li>Why might an opinion vote and an evidence-based score disagree?</li>
      <li>Is it fair to credit one inventor? What do the sources say?</li>
    </ul>
    <h2>Cards</h2>
    {mode === 'empty' ? <Empty>No ideas are published yet, so there are no cards to print. Please check back soon.</Empty> : <>
      {mode === 'example' && <p className="small"><strong>These are EXAMPLE cards</strong> showing the layout. They are placeholders, not real ideas or facts.</p>}
      <ul className="pack-cards">{cards.map((c) => <li key={c.id} className="pack-card">
        <h3>{c.title}{c.isExample && <span className="tag example" style={{ marginLeft: 6 }}>EXAMPLE</span>}</h3>
        {c.summary && <p className="small">{c.summary}</p>}
        {c.facts.length ? <ul className="small">{c.facts.map((f, n) => <li key={n}>{f.field}: <strong>{f.value}</strong> {f.unit} <span className="muted">(Source: <a href={f.sourceUrl} rel="nofollow noopener">{f.sourceTitle || new URL(f.sourceUrl).hostname}</a>)</span>{f.secondary && <> <span className="tag secondary">Secondary source</span></>}</li>)}</ul>
          : <p className="small muted">No confirmed facts yet.</p>}
        <p className="pack-rank">Our rank: ____</p>
      </li>)}</ul>
    </>}
    <p className="small muted">Facts are confirmed by our staff from official or primary sources (some labelled secondary). See <Link href="/method">how we check sources</Link>. You may copy this pack for classroom use.</p>
  </article>)
}
