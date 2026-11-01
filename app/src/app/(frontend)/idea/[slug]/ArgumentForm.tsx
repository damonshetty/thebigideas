'use client'
import { useState } from 'react'
export default function ArgumentForm({ ideaId, signedIn }: { ideaId: number; signedIn: boolean }) {
  const [msg, setMsg] = useState(''), [n, setN] = useState(0)
  if (!signedIn) return <p className="small muted"><a href="/login">Sign in</a> to add an opinion point. Points are checked by a moderator first.</p>
  async function send(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = Object.fromEntries(new FormData(e.currentTarget).entries())
    const r = await fetch('/actions/argument', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...f, ideaId }) })
    setMsg(r.ok ? 'Thank you. Your point is waiting for a moderator and will be labelled Opinion.' : r.status === 429 ? 'Too many points. Please try later.' : (await r.text()) || 'Sorry, that did not send.')
    if (r.ok) e.currentTarget.reset()
  }
  return (<details className="cite"><summary>Add your view (opinion)</summary>
    <form className="stack" onSubmit={send}>
      <fieldset className="decl"><legend>Which side?</legend>
        <label className="check"><input type="radio" name="side" value="for" required /> For</label>
        <label className="check"><input type="radio" name="side" value="against" /> Against</label></fieldset>
      <label htmlFor="arg-text">Your point</label>
      <textarea id="arg-text" name="text" rows={3} minLength={10} maxLength={280} required aria-describedby="arg-count" onChange={(e) => setN(e.target.value.length)} />
      <p id="arg-count" className="small counter">{n} of 280 characters. Shown as Opinion with your display name. No personal details about other people.</p>
      <p><button className="btn">Send for moderation</button></p>
      <p role="status" className="small">{msg}</p>
    </form></details>)
}
