import { isProvisional } from '../components'
/** Criteria and weights table for one method version (shared by /method and /method/v/[version]). */
export function MethodTable({ m }: { m: any }) {
  const cur = m
  return (<>
      <table className="stack"><caption>{`Method v${m.version} criteria and weights`}</caption><thead><tr><th>Criterion</th><th>What it measures</th><th>Evidence (official or primary; secondary shown, not scored)</th><th>Weight</th></tr></thead><tbody>
        {cur.criteria.map((c: any) => <tr key={c.key} id={`c-${c.key}`}><th scope="row"><strong>{c.label}</strong></th><td data-label="What it measures">{c.measures}</td><td data-label="Evidence">{c.evidence}</td>
          <td data-label="Weight" style={{ minWidth: 110 }}>{c.weight}%{isProvisional(cur.status) && <span className="tag draft" style={{ marginLeft: 6 }}>trial</span>}<div className="bar" aria-hidden><i style={{ width: `${c.weight * 2}%` }} /></div></td></tr>)}
      </tbody></table>
  </>)
}
