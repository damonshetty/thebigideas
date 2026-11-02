'use client'
import { useId, useState } from 'react'
import Turnstile from './Turnstile'
const reasons: [string, string][] = [['illegal', 'Illegal content'], ['ip', 'Copyright or confidential material'], ['defamation', 'Defamation'], ['personal_data', 'Personal information'], ['spam', 'Spam'], ['other', 'Something else']]
export default function ReportButton({ target, id, label = 'Report', botCheck = true }: { target: 'ideas' | 'comments' | 'submissions' | 'arguments' | 'facts'; id: number | string; label?: string; botCheck?: boolean }) {
  const [msg, setMsg] = useState(''), [open, setOpen] = useState(false)
  const panel = useId()
  async function send(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = Object.fromEntries(new FormData(e.currentTarget).entries())
    const r = await fetch('/actions/report', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...f, targetCollection: target, targetId: String(id) }) })
    setMsg(r.ok ? 'Thank you. A moderator will review this.' : r.status === 429 ? 'Too many reports. Please try later.' : 'Sorry, that did not send.')
  }
  return (<div className={`report${open ? ' open' : ''}`}>
    <button type="button" className="btn small-btn ghost" aria-expanded={open} aria-controls={panel} onClick={() => setOpen(!open)}>
      <span aria-hidden>⚑</span> {open ? 'Cancel report' : label}</button>
    <div id={panel} hidden={!open}>
    {msg ? <p role="status" className="small">{msg}</p> :
    <form className="stack" onSubmit={send}>
      <label htmlFor={`r-${target}-${id}`}>Why are you reporting this?</label>
      <select id={`r-${target}-${id}`} name="reason" required defaultValue=""><option value="" disabled>Choose a reason</option>{reasons.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
      <label htmlFor={`rd-${target}-${id}`}>Details (optional)</label>
      <textarea id={`rd-${target}-${id}`} name="details" rows={3} maxLength={2000} />
      {botCheck && open && <Turnstile />}
      <p><button className="btn">Send report</button></p>
    </form>}</div>
  </div>)
}
