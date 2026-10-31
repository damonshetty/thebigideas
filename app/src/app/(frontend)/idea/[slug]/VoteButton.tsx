'use client'
import { useState } from 'react'
export default function VoteButton({ ideaId }: { ideaId: number | string }) {
  const [msg, setMsg] = useState('')
  async function vote() {
    const r = await fetch('/actions/vote', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ideaId }) })
    setMsg(r.ok ? 'Thanks, your vote is counted.' : r.status === 401 ? 'Please sign in to vote (member sign-in arrives in phase 4).' : r.status === 409 ? 'You have already voted for this idea.' : 'Sorry, something went wrong.')
    if (r.ok) setTimeout(() => location.reload(), 600)
  }
  return <><button className="btn" onClick={vote}>Vote for this idea</button><p role="status" className="small">{msg}</p></>
}
