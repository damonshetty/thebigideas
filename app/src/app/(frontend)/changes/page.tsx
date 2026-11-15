import Link from 'next/link'
import { pageMeta } from '@/lib/seo'
import { Breadcrumbs } from '../seo-ui'
import { changes, KIND_LABEL } from '@/lib/changes'
import { allMethods } from '@/lib/data'
import { methodPath } from '@/lib/methodVersion'
import { ukDate } from '@/lib/howItWorks'
export const dynamic = 'force-dynamic'
export const metadata = pageMeta({ path: '/changes', title: 'What has changed', description: 'A dated public log of changes to the scoring method, the site and corrections.' })
export default async function Changes() {
  // Approved method versions come straight from the database, dated by their approval.
  const approved = ((await allMethods()) as any[]).filter((m) => m.approvedAt)
    .map((m) => ({ date: new Date(m.approvedAt).toISOString().slice(0, 10), kind: 'method' as const, title: `Scoring method v${m.version} approved`, text: m.changelog ?? '', commits: [] as string[], method: m.version }))
  const list = [...approved, ...changes].sort((a, b) => b.date.localeCompare(a.date))
  return (<div className="prose" style={{ maxWidth: 860 }}>
    <Breadcrumbs crumbs={[{ name: 'What has changed' }]} here="/changes" /><h1>What has changed</h1>
    <p className="lede">A dated log of changes to the scoring method and the site, and of corrections. Every entry has a true date. The method’s own version history is on the <Link href="/method">method page</Link>.</p>
    <p className="small muted">No published facts have been corrected yet. When one is, it will be listed here with its date.</p>
    <ol className="changes">{list.map((c, n) => <li key={n}>
      <p className="small muted"><time dateTime={c.date}>{ukDate(new Date(`${c.date}T12:00:00Z`))}</time> · <span className="tag">{KIND_LABEL[c.kind]}</span></p>
      <h2 className="small-h">{c.title}</h2>
      <p>{c.text}{c.method ? <> <Link href={methodPath(c.method)}>Method v{c.method}</Link>.</> : null}</p>
    </li>)}</ol>
  </div>)
}
