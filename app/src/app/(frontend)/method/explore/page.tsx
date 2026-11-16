import Link from 'next/link'
import path from 'node:path'
import { notFound } from 'next/navigation'
import { pageMeta } from '@/lib/seo'
import { Breadcrumbs } from '../../seo-ui'
import { allMethods, currentMethod, publishedIdeas, rankable, scoreFor } from '@/lib/data'
import { compareByLow } from '@/lib/scoring'
import { explorerDraft, explorerOn, parseWeights, type ExploreIdea } from '@/lib/weightExplorer'
import { loadRecords, parseBand } from '@/lib/ideaRecords'
import { portfolioMode } from '@/lib/portfolio'
import { methodLabel } from '../../components'
import Explorer from './Explorer'
export const dynamic = 'force-dynamic'
export const metadata = pageMeta({ path: '/method/explore', title: 'Try your own weights', description: 'Move the weights of the Big Ideas Score criteria and see how the ranking would change. Your version, not the official ranking.', alwaysNoindex: true })
export default async function Explore({ searchParams }: { searchParams: Promise<{ w?: string }> }) {
  if (!explorerOn()) notFound()
  const m: any = await currentMethod()
  if (!m) return <><h1>Try your own weights</h1><p>No scoring method is published yet.</p></>
  const criteria = (m.criteria as any[]).map((c) => ({ key: c.key, label: c.label ?? c.key, weight: c.weight }))
  // Same ideas, scores and order as /ranking (access rules apply, so portfolio mode shows only published, confirmed, non-EXAMPLE ideas).
  const ideas = (await publishedIdeas({ type: { not_equals: 'user_submitted' } })) as any[]
  const rows = (await Promise.all(ideas.map(async (i) => ({ i, s: await scoreFor(i.id) })))).filter(rankable)
  rows.sort((a, b) => compareByLow(a.s!.calc, b.s!.calc))
  const real: ExploreIdea[] = rows.map(({ i, s }) => ({ id: String(i.id), slug: i.slug, title: i.title, subs: (s!.doc.subScores ?? []).map((x: any) => ({ key: x.key, value: x.value })) }))
  const draft = explorerDraft()
  // Local test mode only: unconfirmed research-record bands, low end of each band (the end the ranking uses).
  const drafts: ExploreIdea[] = draft ? loadRecords(path.join(process.cwd(), '..', 'research', 'ideas')).filter((r) => r.research_status === 'sourced')
    .map((r) => ({ id: `draft-${r.slug}`, slug: r.slug, title: r.title, draft: true, subs: criteria.map((c) => ({ key: c.key, value: parseBand(r.scoring?.criteria?.[c.key]?.band ?? null)?.[0] ?? null })) })) : []
  const versions = ((await allMethods()) as any[]).filter((v) => v.scope === 'global').reverse()
    .map((v) => ({ version: v.version, label: `v${v.version} (${methodLabel(v.status)})`, weights: Object.fromEntries((v.criteria as any[]).map((c) => [c.key, c.weight])) }))
  const initial = parseWeights((await searchParams).w, criteria) ?? criteria.map((c) => ({ key: c.key, weight: c.weight }))
  return (<div className="prose" style={{ maxWidth: 900 }}>
    <Breadcrumbs crumbs={[{ name: 'Method', path: '/method' }, { name: 'Try your own weights' }]} here="/method/explore" />
    <h1>Try your own weights</h1>
    <p className="lede">Move the sliders to give each criterion of <Link href="/method">method v{m.version}</Link> more or less weight, and watch the ranking change. This happens only in your browser: nothing is saved or sent.</p>
    <p className="small"><strong>Missing data:</strong> where an idea has no sourced data for a criterion, nothing is guessed. That criterion counts 0 at the low end and its full weight at the high end, so the score is a range. Like the official ranking, this page orders ideas by the low end.</p>
    {draft && <aside className="draft-banner" role="note"><strong>DRAFT test data.</strong> This local test also lists the {drafts.length} research records using the low end of their unconfirmed draft bands. None of these facts is confirmed or published, and this never appears in portfolio mode.</aside>}
    <Explorer criteria={criteria} ideas={[...real, ...drafts]} versions={versions} initial={initial} portfolio={portfolioMode()} />
  </div>)
}
