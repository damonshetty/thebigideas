import { pageMeta } from '@/lib/seo'
import { explorerOn } from '@/lib/weightExplorer'
import { Breadcrumbs } from '../seo-ui'
import { allMethods } from '@/lib/data'
import Link from 'next/link'
import { DraftMethodBanner, Empty, isProvisional, methodLabel } from '../components'
import { MethodTable } from './MethodTable'
import { methodPath } from '@/lib/methodVersion'
export const dynamic = 'force-dynamic'
export const metadata = pageMeta({ path: '/method', title: 'How the Big Ideas Score works', description: 'How the Big Ideas Score is worked out: six criteria and their weights, the sources we accept, how missing data widens the range, and the method changelog.' })
export default async function Method() {
  const ms = await allMethods() as any[]
  const cur = ms.find((m) => m.scope === 'global' && ['trial', 'approved'].includes(m.status))
  return (<div className="prose" style={{ maxWidth: 860 }}>
    <Breadcrumbs crumbs={[{ name: 'Method' }]} here='/method' /><h1>How we score</h1>
    <p className="lede">The Big Ideas Score is computed from confirmed, sourced facts using a published, versioned method. The People’s rank is separate and never feeds in.</p>
    {!cur ? <Empty>No method published yet.</Empty> : <>
      {isProvisional(cur.status) && <DraftMethodBanner version={cur.version} />}
      <h2>Method <Link className="vlink" href={methodPath(cur.version)}>v{cur.version}</Link> <span className={`tag ${isProvisional(cur.status) ? 'draft' : ''}`}>{methodLabel(cur.status)}</span></h2>
      <MethodTable m={cur} />
      {explorerOn() && <p><Link className="btn ghost" href="/method/explore">Try your own weights</Link> <span className="small muted">See how the ranking would change. Your version, not the official ranking.</span></p>}
      <h2>Rules</h2>
      <ul>
        <li>Only facts confirmed by staff count. Each needs a source link, a checked-on date and a named reviewer. Only official or primary sources count towards the Score. Reliable secondary sources may be shown with a label; aggregators and Wikipedia are leads only, never published.</li>
        <li id="secondary-sources"><strong>Secondary sources are labelled.</strong> A secondary source is a reliable summary of an official or primary source, such as the IEEE History Center wiki (ethw.org). We show these facts with a “Secondary source” label so you can weigh them. Where we find the original official or primary source we add it instead.</li>
        <li id="secondary-in-score"><strong>Secondary facts do not count towards the Score, for now.</strong> A confirmed secondary-source fact is shown on the idea page with its “Secondary source” label, but it is not used to set any sub-score until an official or primary source for it is found. This was decided on 1 Nov 2026 and may be revisited; we will update this page if it changes.</li>
        <li>Every fact shows its source and the date we checked it.</li>
        <li>Where a score input has no sourced data, the page says “No sourced data”. It is never guessed; instead the score shows a wider range.</li>
        <li>Every score shows the method version it was computed with.</li>
        <li><strong>Harms and downsides are shown, not scored.</strong> Each idea page has a separate Downsides section listing harms or negative effects, each from an official, primary or labelled secondary source with the date we checked it. Downsides never add to or subtract from the Big Ideas Score.</li>
        <li>Method changes only happen through a new version, recorded in the public changelog below. A version in use is frozen: changing its weights creates a new draft version, which is not used until it is approved. Each version keeps its own page.</li>
      </ul>
    </>}
    <h2>Changelog</h2>
    <p className="small">Changes to the site and corrections are listed with their dates on <Link href="/changes">What has changed</Link>.</p>
    <div className="table-scroll" role="region" aria-label="Changelog" tabIndex={0}><table><caption>Method changelog</caption><thead><tr><th>Version</th><th>Status</th><th>Approved</th><th>Note</th></tr></thead><tbody>
      {ms.map((m) => <tr key={m.id}><td><Link className="vlink" href={methodPath(m.version)}>v{m.version}</Link>{m.previousVersion ? <span className="small muted"> (from v{m.previousVersion})</span> : null}</td><td>{methodLabel(m.status)}</td><td>{m.approvedAt ? new Date(m.approvedAt).toLocaleDateString('en-GB') : '—'}</td><td>{m.changelog}</td></tr>)}
    </tbody></table></div>
  </div>)
}
