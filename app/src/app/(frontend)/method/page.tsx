import { allMethods } from '@/lib/data'
import { DraftMethodBanner, Empty, isProvisional, methodLabel } from '../components'
export const dynamic = 'force-dynamic'
export const metadata = { title: 'How the Big Ideas Score works' }
export default async function Method() {
  const ms = await allMethods() as any[]
  const cur = ms.find((m) => m.scope === 'global' && m.status !== 'retired')
  return (<div className="prose" style={{ maxWidth: 860 }}>
    <h1>How we score</h1>
    <p className="lede">The Big Ideas Score is computed from confirmed, sourced facts using a published, versioned method. The People’s rank is separate and never feeds in.</p>
    {!cur ? <Empty>No method published yet.</Empty> : <>
      {isProvisional(cur.status) && <DraftMethodBanner version={cur.version} />}
      <h2>Method v{cur.version} <span className={`tag ${isProvisional(cur.status) ? 'draft' : ''}`}>{methodLabel(cur.status)}</span></h2>
      <table className="stack"><caption className="sr-only">Method criteria and weights</caption><thead><tr><th>Criterion</th><th>What it measures</th><th>Evidence (official or primary; secondary labelled)</th><th>Weight</th></tr></thead><tbody>
        {cur.criteria.map((c: any) => <tr key={c.key} id={`c-${c.key}`}><th scope="row"><strong>{c.label}</strong></th><td data-label="What it measures">{c.measures}</td><td data-label="Evidence">{c.evidence}</td>
          <td data-label="Weight" style={{ minWidth: 110 }}>{c.weight}%{isProvisional(cur.status) && <span className="tag draft" style={{ marginLeft: 6 }}>trial</span>}<div className="bar" aria-hidden><i style={{ width: `${c.weight * 2}%` }} /></div></td></tr>)}
      </tbody></table>
      <h2>Rules</h2>
      <ul>
        <li>Only facts confirmed by staff count. Each needs a source link, a checked-on date and a named reviewer. Sources are official, primary or reliable secondary; aggregators and Wikipedia are leads only, never published.</li>
        <li id="secondary-sources"><strong>Secondary sources are labelled.</strong> A secondary source is a reliable summary of an official or primary source, such as the IEEE History Center wiki (ethw.org). We show these facts with a “Secondary source” label so you can weigh them. Where we find the original official or primary source we add it instead.</li>
        <li>Every fact shows its source and the date we checked it.</li>
        <li>Missing data is shown as missing. It is never guessed; instead the score shows a wider range.</li>
        <li>Every score shows the method version it was computed with.</li>
        <li><strong>Harms and downsides are shown, not scored.</strong> Each idea page has a separate Downsides section listing harms or negative effects, each from an official, primary or labelled secondary source with the date we checked it. Downsides never add to or subtract from the Big Ideas Score.</li>
        <li>Method changes only happen through a new version, recorded in the public changelog below.</li>
      </ul>
    </>}
    <h2>Changelog</h2>
    <div className="table-scroll" role="region" aria-label="Changelog" tabIndex={0}><table><thead><tr><th>Version</th><th>Status</th><th>Approved</th><th>Note</th></tr></thead><tbody>
      {ms.map((m) => <tr key={m.id}><td>v{m.version}</td><td>{methodLabel(m.status)}</td><td>{m.approvedAt ? new Date(m.approvedAt).toLocaleDateString('en-GB') : '—'}</td><td>{m.changelog}</td></tr>)}
    </tbody></table></div>
  </div>)
}
