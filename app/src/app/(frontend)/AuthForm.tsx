'use client'
import Turnstile from './Turnstile'
import { useState } from 'react'
type Field = { name: string; label: string; type?: string; autoComplete?: string; minLength?: number; hint?: string }
export default function AuthForm({ endpoint, fields, checks = [], radios, submit, success, redirect, extra = {}, botCheck = false }:
  { endpoint: string; fields: Field[]; checks?: { name: string; label: React.ReactNode }[]; radios?: { name: string; legend: string; hint?: string; options: { value: string; label: string }[] }; submit: string; success: string; redirect?: string; extra?: Record<string, string>; botCheck?: boolean }) {
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null); const [busy, setBusy] = useState(false)
  async function go(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true)
    const body: any = { ...extra, ...Object.fromEntries(new FormData(e.currentTarget).entries()) }
    const r = await fetch(endpoint, { method: 'POST', credentials: 'include', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
    setBusy(false)
    let t = ''; try { const j = await r.clone().json(); t = j.message || j.errors?.[0]?.message || '' } catch { t = await r.text() }
    if (r.ok) { setMsg({ ok: true, t: success }); if (redirect) setTimeout(() => (location.href = redirect), 400) }
    else setMsg({ ok: false, t: r.status === 429 ? 'Too many attempts. Please wait and try again.' : t || 'That did not work. Please check and try again.' })
  }
  return (<form className="stack auth" onSubmit={go} noValidate={false}>
    {fields.map((f) => <div key={f.name}><label htmlFor={f.name}>{f.label}</label>
      <input id={f.name} name={f.name} type={f.type || 'text'} required autoComplete={f.autoComplete} minLength={f.minLength} aria-describedby={f.hint ? `${f.name}-h` : undefined} />
      {f.hint && <p id={`${f.name}-h`} className="small muted" style={{ margin: '4px 0 0' }}>{f.hint}</p>}</div>)}
    {radios && <fieldset style={{ border: 0, padding: 0, margin: '18px 0 0' }}><legend style={{ fontWeight: 600 }}>{radios.legend}</legend>
      {radios.hint && <p className="small muted" style={{ margin: '4px 0' }}>{radios.hint}</p>}
      {radios.options.map((o) => <label key={o.value} className="check"><input type="radio" name={radios.name} value={o.value} required /> {o.label}</label>)}</fieldset>}
    {checks.map((c) => <label key={c.name} className="check"><input type="checkbox" name={c.name} required /> <span>{c.label}</span></label>)}
    {botCheck && <Turnstile />}
    <p style={{ marginTop: 20 }}><button className="btn" disabled={busy}>{submit}</button></p>
    {msg && <p role="status" className={msg.ok ? 'ok' : 'err'}>{msg.t}</p>}
  </form>)
}
