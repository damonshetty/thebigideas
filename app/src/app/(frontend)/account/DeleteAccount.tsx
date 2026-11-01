'use client'
import { useState } from 'react'
export default function DeleteAccount() {
  const [msg, setMsg] = useState(''), [busy, setBusy] = useState(false)
  async function go(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true)
    const f = Object.fromEntries(new FormData(e.currentTarget).entries())
    const r = await fetch('/actions/account/delete', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(f) })
    setBusy(false)
    if (r.ok) { setMsg('Your account has been deleted.'); setTimeout(() => (location.href = '/'), 1500) } else setMsg(await r.text())
  }
  return (<form className="stack" onSubmit={go}>
    <label htmlFor="del-pw">Your password</label>
    <input id="del-pw" name="password" type="password" autoComplete="current-password" required />
    <label htmlFor="del-confirm">Type DELETE to confirm</label>
    <input id="del-confirm" name="confirm" required pattern="DELETE" autoComplete="off" />
    <p><button className="btn danger" disabled={busy}>Delete my account</button></p>
    {msg && <p role="status">{msg}</p>}
  </form>)
}
