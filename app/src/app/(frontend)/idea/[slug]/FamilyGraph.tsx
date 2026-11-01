'use client'
import { useRef, useState } from 'react'
type N = { id: string; label: string; slug: string; self?: boolean }
type E = { from: string; to: string; label: string }
/** Optional graph view. Cytoscape is only downloaded on click; the list above is the accessible version. */
export default function FamilyGraph({ nodes, edges }: { nodes: N[]; edges: E[] }) {
  const ref = useRef<HTMLDivElement>(null)
  const [state, setState] = useState<'idle' | 'loading' | 'shown' | 'error'>('idle')
  async function show() {
    setState('loading')
    try {
      const cytoscape = (await import('cytoscape')).default
      const cy = cytoscape({
        container: ref.current, userPanningEnabled: true, userZoomingEnabled: false, maxZoom: 1.1, boxSelectionEnabled: false, autoungrabify: true,
        elements: [...nodes.map((n) => ({ data: { id: n.id, label: n.label, slug: n.slug, self: n.self ? 1 : 0 } })),
          ...edges.map((e, i) => ({ data: { id: `e${i}`, source: e.from, target: e.to, label: e.label } }))],
        style: [
          { selector: 'node', style: { label: 'data(label)', 'text-wrap': 'wrap', 'text-max-width': '140px', 'font-size': 12, 'background-color': '#1f4fd6', color: '#14161a', 'text-valign': 'bottom', 'text-margin-y': 6 } },
          { selector: 'node[self = 1]', style: { 'background-color': '#a0102b', width: 36, height: 36 } },
          { selector: 'edge', style: { label: 'data(label)', 'font-size': 10, 'curve-style': 'bezier', 'target-arrow-shape': 'triangle', 'line-color': '#8a8f98', 'target-arrow-color': '#8a8f98', width: 2, 'text-background-color': '#fff', 'text-background-opacity': 1 } },
        ],
        layout: { name: 'breadthfirst', directed: true, spacingFactor: 1.2, padding: 40, animate: false },
      })
      cy.resize(); cy.layout({ name: 'breadthfirst', directed: true, spacingFactor: 3, padding: 50 } as any).run()
      cy.on('tap', 'node', (ev) => { const s = ev.target.data('slug'); if (s && !ev.target.data('self')) window.location.href = `/idea/${s}` })
      setState('shown')
    } catch { setState('error') }
  }
  return (<div className="graph-wrap">
    {state !== 'shown' && <button type="button" className="btn small-btn ghost" onClick={show} disabled={state === 'loading'}>{state === 'loading' ? 'Loading graph…' : 'Show as a graph'}</button>}
    {state === 'error' && <p role="status" className="small">The graph could not load. The list above has the same information.</p>}
    <div ref={ref} className={state === 'loading' || state === 'shown' ? 'graph' : ''} aria-hidden="true" />
  </div>)
}
