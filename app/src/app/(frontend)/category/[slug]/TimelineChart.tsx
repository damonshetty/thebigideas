'use client'
import { useRef, useState } from 'react'
type P = { year: number; label: string; title: string }
/** Optional chart. Observable Plot is only downloaded when the reader asks for it; the list above is the accessible version. */
export default function TimelineChart({ points }: { points: P[] }) {
  const ref = useRef<HTMLDivElement>(null)
  const [state, setState] = useState<'idle' | 'loading' | 'shown' | 'error'>('idle')
  async function show() {
    setState('loading')
    try {
      const Plot = await import('@observablehq/plot')
      const chart = Plot.plot({
        width: Math.min(ref.current?.clientWidth || 640, 960), height: 120 + points.length * 4, marginLeft: 90, marginRight: 90, marginTop: 40, style: { fontSize: '13px' },
        x: { label: 'Origin year', tickFormat: (d: number) => (d < 0 ? `${-d} BCE` : String(d)) }, y: { axis: null },
        marks: [Plot.ruleY([0]), Plot.dot(points, { x: 'year', y: 0, r: 6, fill: '#1f4fd6', title: (d: P) => `${d.title} (${d.label})` }),
          Plot.text(points, { x: 'year', y: 0, text: 'title', dy: -14, lineWidth: 12, fontSize: 12 })],
      })
      chart.setAttribute('aria-hidden', 'true')
      ref.current?.replaceChildren(chart); setState('shown')
    } catch { setState('error') }
  }
  return (<div className="tl-chart">
    {state !== 'shown' && <button type="button" className="btn small-btn ghost" onClick={show} disabled={state === 'loading'}>{state === 'loading' ? 'Loading chart…' : 'Show as a chart'}</button>}
    {state === 'error' && <p role="status" className="small">The chart could not load. The list above has the same information.</p>}
    <div ref={ref} />
  </div>)
}
