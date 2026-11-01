import Link from 'next/link'
import { publishedIdeas, scoreFor, currentMethod } from '@/lib/data'
import { DraftMethodBanner, Empty, IdeaRow, isProvisional, methodLabel } from '../components'
export const dynamic = 'force-dynamic'
export const metadata = { title: 'Big Ideas Score ranking' }
export default async function Ranking() {
  const ideas = (await publishedIdeas({ type: { not_equals: 'user_submitted' } })) as any[]
  const rows = (await Promise.all(ideas.map(async (i) => ({ i, s: await scoreFor(i.id) })))).filter((r) => r.s)
  const m: any = await currentMethod()
  rows.sort((a, b) => (b.s!.calc.low) - (a.s!.calc.low))
  return (<>
    <h1>Big Ideas Score ranking</h1>
    <p className="lede">Ranked by <Link href="/method">method {m ? `v${m.version}` : ''}</Link>{m ? ` (${methodLabel(m.status)})` : ''}. New Ideas and People’s votes are kept out of this list.</p>
    {rows.some((r) => isProvisional(r.s!.method.status)) && <DraftMethodBanner version={m?.version} />}
    {rows.length ? <ol className="rank">{rows.map(({ i, s }) => <IdeaRow key={i.id} idea={i} right={<span><strong>{s!.calc.total ?? `${s!.calc.low}–${s!.calc.high}`}</strong></span>} />)}</ol> : <Empty>No scored ideas yet.</Empty>}
  </>)
}
