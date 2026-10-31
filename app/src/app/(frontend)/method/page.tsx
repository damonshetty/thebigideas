import { allMethods } from '@/lib/data'
import { DraftMethodBanner, Empty } from '../components'
export const dynamic = 'force-dynamic'
export const metadata = { title: 'How the Big Ideas Score works' }
const harms: Record<string, string> = { undecided: 'Not yet decided: either a published “downsides” note or a net-impact deduction. Awaiting Damon’s decision.', note: 'Harms are shown in a published downsides note; they do not change the score.', deduction: 'Harms reduce the score through a net-impact adjustment.' }
export default async function Method() {
  const ms = await allMethods() as any[]
  const cur = ms.find((m) => m.scope === 'global' && m.status !== 'retired')
  return (<div className="prose" style={{ maxWidth: 860 }}>
    <h1>How we score</h1>
    <p className="lede">The Big Ideas Score is computed from confirmed, sourced facts using a published, versioned method. The People’s rank is separate and never feeds in.</p>
    {!cur ? <Empty>No method published yet.</Empty> : <>
      {cur.status === 'draft' && <DraftMethodBanner version={cur.version} />}
      <h2>Method v{cur.version} <span className={`tag ${cur.status === 'draft' ? 'draft' : ''}`}>{cur.status === 'draft' ? 'Draft, awaiting approval' : 'Approved'}</span></h2>
      <table><thead><tr><th>Criterion</th><th>What it measures</th><th>Evidence (primary sources only)</th><th>Weight</th></tr></thead><tbody>
        {cur.criteria.map((c: any) => <tr key={c.key}><td><strong>{c.label}</strong></td><td>{c.measures}</td><td>{c.evidence}</td>
          <td style={{ minWidth: 110 }}>{c.weight}%{cur.status === 'draft' && <span className="tag draft" style={{ marginLeft: 6 }}>draft</span>}<div className="bar" aria-hidden><i style={{ width: `${c.weight * 2}%` }} /></div></td></tr>)}
      </tbody></table>
      <h2>Rules</h2>
      <ul>
        <li>Only facts confirmed from official or primary sources count. Aggregators and Wikipedia are leads only, never published.</li>
        <li>Every fact shows its source and the date we checked it.</li>
        <li>Missing data is shown as missing. It is never guessed; instead the score shows a wider range.</li>
        <li>Every score shows the method version it was computed with.</li>
        <li>Harms and downsides: {harms[cur.harmsHandling ?? 'undecided']}</li>
        <li>Method changes only happen through a new version, recorded in the public changelog below.</li>
      </ul>
    </>}
    <h2>Changelog</h2>
    <table><thead><tr><th>Version</th><th>Status</th><th>Approved</th><th>Note</th></tr></thead><tbody>
      {ms.map((m) => <tr key={m.id}><td>v{m.version}</td><td>{m.status === 'draft' ? 'Draft, awaiting approval' : m.status}</td><td>{m.approvedAt ? new Date(m.approvedAt).toLocaleDateString('en-GB') : '—'}</td><td>{m.changelog}</td></tr>)}
    </tbody></table>
  </div>)
}
