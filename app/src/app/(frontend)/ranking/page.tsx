import { methodPath } from '@/lib/methodVersion'
import { compareByLow } from '@/lib/scoring'
import { pageMeta } from '@/lib/seo'
import { explorerOn } from '@/lib/weightExplorer'
import { Breadcrumbs, JsonLd } from '../seo-ui'
import { rankingItemListLd } from '@/lib/seo'
import Link from 'next/link'
import { publishedIdeas, scoreFor, currentMethod, rankable, howStats } from '@/lib/data'
import { HowItWorks } from '../HowItWorks'
import { siteConfig } from '@/lib/siteConfig'
import { portfolioMode } from '@/lib/portfolio'
import { DraftMethodBanner, Empty, IdeaRow, isProvisional, methodLabel } from '../components'
export const dynamic = 'force-dynamic'
export const metadata = pageMeta({ path: '/ranking', title: 'Big Ideas Score ranking', description: 'Ideas ranked by the Big Ideas Score, an evidence-based score built from staff-confirmed, sourced facts using a published method.' })
export default async function Ranking() {
  const ideas = (await publishedIdeas({ type: { not_equals: 'user_submitted' } })) as any[]
  const rows = (await Promise.all(ideas.map(async (i) => ({ i, s: await scoreFor(i.id) })))).filter(rankable)
  const m: any = await currentMethod()
  const hs = await howStats(rows.map((r) => r.i.id))
  rows.sort((a, b) => compareByLow(a.s!.calc, b.s!.calc))
  return (<>
    {(() => { const ld = rankingItemListLd('Big Ideas Score ranking', '/ranking', rows.map((r) => r.i)); return ld ? <JsonLd data={ld} /> : null })()}
    <Breadcrumbs crumbs={[{ name: 'Big Ideas Score ranking' }]} here='/ranking' /><h1>Big Ideas Score ranking</h1>
    <p className="lede">Ranked by <Link href={m ? methodPath(m.version) : '/method'}>method {m ? `v${m.version}` : ''}</Link>{m ? ` (${methodLabel(m.status)})` : ''}. New Ideas and People’s votes are kept out of this list. <Link href="/score-vs-crowd">Compare with the People’s rank</Link>.</p>
    <HowItWorks kind="score" method={m} confirmedFacts={hs.facts} dates={[hs.lastFact, ...rows.map((r) => r.s!.doc.computedAt)]} minBallots={siteConfig.minBallots} votingOff={portfolioMode()} />
    {explorerOn() && <p className="small"><Link href="/method/explore">Try your own weights</Link> to see how this order would change.</p>}
    {rows.some((r) => isProvisional(r.s!.method.status)) && <DraftMethodBanner version={m?.version} />}
    {rows.length ? <ol className="rank">{rows.map(({ i, s }) => <IdeaRow key={i.id} idea={i} right={<span><strong>{s!.calc.total ?? `${s!.calc.low}–${s!.calc.high}`}</strong></span>} />)}</ol> : <Empty>No scored ideas yet.</Empty>}
  </>)
}
