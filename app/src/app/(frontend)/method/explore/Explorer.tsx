'use client'
import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { explore, formatWeights, type CriterionInfo, type ExploreIdea } from '@/lib/weightExplorer'
import type { Criterion } from '@/lib/scoring'
type Version = { version: string; label: string; weights: Record<string, number> }
export default function Explorer({ criteria, ideas, versions, initial, portfolio }: { criteria: CriterionInfo[]; ideas: ExploreIdea[]; versions: Version[]; initial: Criterion[]; portfolio: boolean }) {
  const official = criteria.map((c) => ({ key: c.key, weight: c.weight }))
  const [raw, setRaw] = useState<Criterion[]>(initial)
  const r = useMemo(() => explore(ideas, criteria, raw), [ideas, criteria, raw])
  const moved = r.rows.filter((x) => x.delta).length
  const [said, setSaid] = useState('')
  const [origin, setOrigin] = useState('')
  const query = r.same && !r.allZero ? '' : `?w=${formatWeights(raw)}`
  useEffect(() => { setOrigin(window.location.origin) }, [])
  useEffect(() => {
    window.history.replaceState(null, '', `/method/explore${query}`)
    // Announce after the visitor pauses, so each slider step is not read out.
    const t = setTimeout(() => setSaid(r.allZero ? 'Every weight is 0, so the official weights are used.' : r.same ? 'Official weights: this matches the official ranking.'
      : `Your version, not the official ranking. ${moved} idea${moved === 1 ? '' : 's'} moved.${r.rows[0] ? ` Number 1 is ${r.rows[0].idea.title}.` : ''}`), 600)
    return () => clearTimeout(t)
  }, [query, r, moved])
  const set = (k: string, v: number) => setRaw((w) => w.map((c) => (c.key === k ? { ...c, weight: v } : c)))
  const eff = Object.fromEntries(r.weights.map((w) => [w.key, w.weight]))
  return (<>
    <section aria-labelledby="ex-w" className="card explore-weights">
      <h2 id="ex-w" className="small-h">Your weights</h2>
      {criteria.map((c) => { const v = raw.find((x) => x.key === c.key)?.weight ?? 0
        return <div key={c.key} className="ex-slider">
          <label htmlFor={`w-${c.key}`}>{c.label} <span className="muted small">(official {c.weight}%, yours {eff[c.key]}%)</span></label>
          <input id={`w-${c.key}`} type="range" min={0} max={100} step={5} value={v} aria-valuetext={`${v}, which is ${eff[c.key]}% of the total`} onChange={(e) => set(c.key, Number(e.target.value))} />
        </div> })}
      <p className="small muted">Weights are shares: they are scaled to add up to 100%.</p>
      <p className="cta-row"><button type="button" className="btn ghost" onClick={() => setRaw(official)} disabled={r.same}>Reset to the official weights</button></p>
    </section>
    <p className={`banner ${r.same ? '' : 'gate'}`} role="status" aria-live="polite">{said || 'Official weights: this matches the official ranking.'}</p>
    {!r.same && <p><strong>This is your version, not the official ranking.</strong> <Link href="/ranking">See the official ranking</Link>.</p>}
    <h2 id="ex-list">{r.same ? 'Ranking with the official weights' : 'Your version of the ranking'}</h2>
    {ideas.length === 0 ? <p className="empty">{portfolio ? 'No ideas have confirmed facts yet, so there is nothing to rank. The sliders still show how the method weighs each criterion.' : 'No scored ideas yet, so there is nothing to rank.'}</p>
      : <ol className="rank explore-list" aria-labelledby="ex-list">{r.rows.map((x) => <li key={x.idea.id}>
        <div><strong>{x.idea.draft ? x.idea.title : <Link href={`/idea/${x.idea.slug}`}>{x.idea.title}</Link>}</strong>{x.idea.draft && <span className="tag draft" style={{ marginLeft: 6 }}>Draft data</span>}
          <span className="small muted"> · {x.idea.draft ? `low end ${x.low} (draft bands)` : x.missing.length ? `${x.low}–${x.high}` : x.low} · #{x.officialRank} with the official weights</span></div>
        {x.reason && <p className="small">{x.reason}</p>}
      </li>)}</ol>}
    <h2 id="ex-cmp">Method versions side by side</h2>
    <div className="table-scroll" role="region" aria-labelledby="ex-cmp" tabIndex={0}><table><caption>Official method weights and yours</caption>
      <thead><tr><th scope="col">Criterion</th>{versions.map((v) => <th scope="col" key={v.version}>{v.label}</th>)}<th scope="col">Your weights</th></tr></thead>
      <tbody>{criteria.map((c) => <tr key={c.key}><th scope="row">{c.label}</th>{versions.map((v) => <td key={v.version}>{v.weights[c.key] ?? '—'}%</td>)}<td>{eff[c.key]}%</td></tr>)}</tbody></table></div>
    <div className="copybox"><label htmlFor="ex-share" className="small"><strong>Link to these weights</strong></label>
      <input id="ex-share" readOnly value={`${origin}/method/explore${query}`} onFocus={(e) => e.currentTarget.select()} /></div>
  </>)
}
