'use client'
import Link from 'next/link'
import { useState } from 'react'
export default function SubmitForm({ categories }: { categories: { id: number; name: string }[] }) {
  const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false)
  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true)
    const f = new FormData(e.currentTarget)
    const body = Object.fromEntries(f.entries())
    const r = await fetch('/actions/submit', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
    setBusy(false)
    setMsg(r.ok ? 'Thank you. Your idea is waiting for a moderator.' : r.status === 401 ? 'Please sign in to submit (member sign-in arrives in phase 4).' : (await r.text()) || 'Something went wrong.')
  }
  return (<form className="stack" onSubmit={onSubmit}>
    <div className="banner warn" role="alert" id="ipwarn">
      <strong>Before you submit: patents.</strong> Publishing an idea publicly can stop you patenting it later, because a patent needs the invention to be new. If you may want a patent, get professional advice before submitting. Ideas themselves are not protected by copyright; only your wording and images are.
    </div>
    <label htmlFor="title">Idea title</label><input id="title" name="title" type="text" required maxLength={120} />
    <label htmlFor="description">Describe it in plain words</label><textarea id="description" name="description" rows={6} required maxLength={5000} />
    <label htmlFor="category">Closest category (optional)</label>
    <select id="category" name="category"><option value="">Choose…</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
    <label htmlFor="link">Link (optional)</label><input id="link" name="link" type="url" />
    <fieldset style={{ border: 0, padding: 0, marginTop: 20 }}><legend style={{ fontWeight: 600 }}>Declarations (all required)</legend>
      <label className="check"><input type="checkbox" name="ipWarningAcknowledged" required aria-describedby="ipwarn" /> I have read the patent warning above.</label>
      <label className="check"><input type="checkbox" name="declOriginator" required /> I am the originator of this idea, or have the right to submit it.</label>
      <label className="check"><input type="checkbox" name="declNoConfidential" required /> It contains no confidential or third-party material.</label>
      <label className="check"><input type="checkbox" name="declLicence" required /> <span>I accept the <Link href="/legal/submission-licence" target="_blank">Submission Licence</Link> (draft v0.1). I keep ownership of my idea.</span></label>
    </fieldset>
    <p><button className="btn" disabled={busy}>Submit for moderation</button></p>
    <p role="status">{msg}</p>
  </form>)
}
