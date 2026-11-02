'use client'
import { useState } from 'react'
import Turnstile from '../../Turnstile'
export default function SuggestForm({ factId }: { factId: number }) {
  const [msg, setMsg] = useState(''), [busy, setBusy] = useState(false), [done, setDone] = useState(false)
  async function send(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true)
    const f = Object.fromEntries(new FormData(e.currentTarget).entries())
    const r = await fetch('/actions/correction', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...f, factId }) })
    setBusy(false); setDone(r.ok)
    setMsg(r.ok ? 'Thank you. Your suggestion is in the moderation queue. A moderator checks it against an official or primary source before anything changes.'
      : r.status === 429 ? 'Too many suggestions. Please try again later.' : r.status === 401 ? 'Please sign in first.' : (await r.text()) || 'Sorry, that did not send.')
  }
  if (done) return <p role="status">{msg}</p>
  return (<form className="stack" onSubmit={send}>
    <label htmlFor="sourceUrl">Suggested source link (optional)</label>
    <input id="sourceUrl" name="sourceUrl" type="url" maxLength={500} inputMode="url" aria-describedby="src-help" />
    <p id="src-help" className="small muted">Best: the official or primary source, such as the original paper, patent or government record.</p>
    <label htmlFor="note">What is wrong or missing?</label>
    <textarea id="note" name="note" rows={5} required minLength={10} maxLength={2000} aria-describedby="note-help" />
    <p id="note-help" className="small muted">10 to 2,000 characters. Please do not include personal details about anyone.</p>
    <Turnstile />
    <p><button className="btn" disabled={busy}>{busy ? 'Sending…' : 'Send suggestion'}</button></p>
    <p role="status">{msg}</p>
  </form>)
}
