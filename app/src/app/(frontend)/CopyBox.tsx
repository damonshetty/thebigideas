'use client'
import { useState } from 'react'
export default function CopyBox({ id, label, text }: { id: string; label: string; text: string }) {
  const [done, setDone] = useState(false)
  return (<div className="copybox">
    <label htmlFor={id} className="small"><strong>{label}</strong></label>
    <textarea id={id} readOnly value={text} rows={Math.min(7, text.split('\n').length + 1)} onFocus={(e) => e.currentTarget.select()} />
    <button type="button" className="btn small-btn ghost" onClick={async () => { try { await navigator.clipboard.writeText(text); setDone(true) } catch { setDone(false) } }}>Copy</button>
    <span role="status" className="small">{done ? ' Copied.' : ''}</span>
  </div>)
}
