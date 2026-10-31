'use client'
import { useState } from 'react'
export default function CommentForm({ ideaId, parentId, signedIn }: { ideaId: number | string; parentId?: number | string; signedIn: boolean }) {
  const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false)
  if (!signedIn) return <p className="small"><a href="/login">Sign in</a> or <a href="/signup">join</a> to comment.</p>
  async function send(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true)
    const body = String(new FormData(e.currentTarget).get('body') || '')
    const r = await fetch('/actions/comment', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ideaId, parentId, body }) })
    setBusy(false)
    if (r.ok) { const j = await r.json(); setMsg(j.status === 'pending' ? 'Thanks. Your comment will appear once a moderator approves it.' : 'Posted.'); if (j.status !== 'pending') setTimeout(() => location.reload(), 500) }
    else setMsg(r.status === 429 ? 'You are commenting too fast. Please wait a while.' : (await r.text()) || 'Sorry, something went wrong.')
  }
  const id = `c-${parentId ?? 'top'}`
  return (<form className="stack" onSubmit={send}>
    <label htmlFor={id}>{parentId ? 'Your reply' : 'Add a comment'}</label>
    <textarea id={id} name="body" rows={parentId ? 2 : 4} required maxLength={4000} />
    <p><button className="btn" disabled={busy}>{parentId ? 'Reply' : 'Post comment'}</button></p>
    <p role="status" className="small">{msg}</p>
  </form>)
}
