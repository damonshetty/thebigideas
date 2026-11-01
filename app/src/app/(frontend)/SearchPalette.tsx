'use client'
import { useEffect, useRef, useState } from 'react'
type Hit = { slug: string; title: string; isExample?: boolean }
/** Quick search: Ctrl/Cmd+K or "/". Native <dialog> + ARIA combobox. The /search link remains the no-JS fallback. */
export default function SearchPalette() {
  const dlg = useRef<HTMLDialogElement>(null), input = useRef<HTMLInputElement>(null)
  const [q, setQ] = useState(''), [hits, setHits] = useState<Hit[]>([]), [act, setAct] = useState(-1), [msg, setMsg] = useState('')
  const open = () => { dlg.current?.showModal(); setTimeout(() => input.current?.focus(), 0) }
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement, typing = /INPUT|TEXTAREA|SELECT/.test(t.tagName) || t.isContentEditable
      if ((e.key === 'k' && (e.ctrlKey || e.metaKey)) || (e.key === '/' && !typing)) { e.preventDefault(); open() }
    }
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k)
  }, [])
  useEffect(() => {
    const term = q.trim(); if (term.length < 2) { setHits([]); setMsg(''); return }
    const c = new AbortController()
    const t = setTimeout(async () => {
      try {
        const r = await fetch(`/actions/similar?q=${encodeURIComponent(term)}`, { signal: c.signal })
        if (!r.ok) { setMsg(r.status === 429 ? 'Too many searches. Wait a moment.' : 'Search is unavailable.'); return }
        const h = (await r.json()).hits as Hit[]; setHits(h); setAct(h.length ? 0 : -1); setMsg(h.length ? `${h.length} results` : 'No matching ideas.')
      } catch {}
    }, 200)
    return () => { clearTimeout(t); c.abort() }
  }, [q])
  const go = (h?: Hit) => { window.location.href = h ? `/idea/${h.slug}` : `/search?q=${encodeURIComponent(q)}` }
  const key = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setAct((a) => Math.min(a + 1, hits.length - 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setAct((a) => Math.max(a - 1, 0)) }
    else if (e.key === 'Enter') { e.preventDefault(); go(hits[act]) }
  }
  return (<>
    <button type="button" className="btn small-btn ghost palette-btn" onClick={open} aria-keyshortcuts="Control+K /">Quick search <kbd>/</kbd></button>
    <dialog ref={dlg} className="palette" aria-label="Quick search" onClose={() => { setQ(''); setHits([]) }} onClick={(e) => { if (e.target === dlg.current) dlg.current?.close() }}>
      <label htmlFor="pal-q" className="small">Search ideas</label>
      <input id="pal-q" ref={input} type="search" role="combobox" aria-expanded={hits.length > 0} aria-controls="pal-list" aria-autocomplete="list"
        aria-activedescendant={act >= 0 ? `pal-${act}` : undefined} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={key} autoComplete="off" />
      <ul id="pal-list" role="listbox" aria-label="Results">{hits.map((h, n) => <li key={h.slug} id={`pal-${n}`} role="option" aria-selected={n === act}
        className={n === act ? 'on' : ''} onMouseEnter={() => setAct(n)} onClick={() => go(h)}>{h.title}{h.isExample ? ' (example)' : ''}</li>)}</ul>
      <p role="status" className="small muted">{msg}</p>
      <p className="small muted">↑ ↓ to move, Enter to open, Esc to close. <a href={`/search?q=${encodeURIComponent(q)}`}>Full search</a></p>
    </dialog></>)
}
