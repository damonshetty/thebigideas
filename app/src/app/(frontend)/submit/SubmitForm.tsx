'use client'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { priorArtLinks } from '@/lib/insights'
const Counter = ({ id, n, max }: { id: string; n: number; max: number }) =>
  <p id={id} className={`small counter${n > max * 0.9 ? ' near' : ''}`}>{n} of {max} characters{n >= max ? ' (limit reached)' : ''}</p>
export default function SubmitForm({ categories, signedIn }: { categories: { id: number; name: string }[]; signedIn: boolean }) {
  const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false)
  const [title, setTitle] = useState(''); const [desc, setDesc] = useState('')
  const [similar, setSimilar] = useState<{ slug: string; title: string }[] | null>(null)
  useEffect(() => {
    const q = title.trim(); if (q.length < 3) { setSimilar(null); return }
    const ctl = new AbortController()
    const t = setTimeout(async () => {
      try { const r = await fetch(`/actions/similar?q=${encodeURIComponent(q)}`, { signal: ctl.signal }); if (r.ok) setSimilar((await r.json()).hits) } catch {}
    }, 400)
    return () => { clearTimeout(t); ctl.abort() }
  }, [title])
  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true)
    const body = Object.fromEntries(new FormData(e.currentTarget).entries())
    const r = await fetch('/actions/submit', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
    setBusy(false)
    setMsg(r.ok ? 'Thank you. Your idea is waiting for a moderator. We aim to review it within 7 days.' : r.status === 401 ? 'Please sign in to submit.' : (await r.text()) || 'Something went wrong.')
  }
  const art = priorArtLinks(title)
  return (<form className="stack" onSubmit={onSubmit}>
    <div className="banner warn" id="ipwarn">
      <strong>Before you submit: patents.</strong> Publishing an idea publicly can stop you patenting it later, because a patent needs the invention to be new.
      <details><summary>Read more</summary><p>If you may want a patent, get professional advice before submitting. Ideas themselves are not protected by copyright; only your wording and images are.</p></details>
    </div>
    <label htmlFor="title">Idea title</label>
    <input id="title" name="title" type="text" required maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} aria-describedby="title-count" />
    <Counter id="title-count" n={title.length} max={120} />
    {similar && <div className="similar" role="status" aria-live="polite">
      {similar.length ? <><p className="small"><strong>Similar ideas already listed.</strong> Check these first; a duplicate may be merged. This is only a check: you can still submit.</p>
        <ul className="small">{similar.map((h) => <li key={h.slug}><a href={`/idea/${h.slug}`} target="_blank" rel="noopener">{h.title}<span className="sr-only"> (opens in a new tab)</span></a></li>)}</ul></>
        : <p className="small muted">No similar ideas found on this site.</p>}
    </div>}
    {art.length > 0 && <details className="prior-art"><summary>Check prior art (patent searches)</summary>
      <p className="small">These open other websites with your title in the link. Nothing is sent until you click. This is not legal advice.</p>
      <ul className="small">{art.map((a) => <li key={a.name}><a href={a.url} target="_blank" rel="noopener noreferrer">{a.name}</a></li>)}</ul></details>}
    <label htmlFor="description">Describe it in plain words</label>
    <textarea id="description" name="description" rows={6} required maxLength={5000} value={desc} onChange={(e) => setDesc(e.target.value)} aria-describedby="desc-count desc-help" />
    <p id="desc-help" className="small muted">What it is, what problem it solves, and what is new about it. No personal details about other people.</p>
    <Counter id="desc-count" n={desc.length} max={5000} />
    <label htmlFor="category">Closest category (optional)</label>
    <select id="category" name="category"><option value="">Choose…</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
    <label htmlFor="link">Link (optional)</label><input id="link" name="link" type="url" />
    <fieldset className="decl"><legend>Declarations (all required)</legend>
      <label className="check"><input type="checkbox" name="ipWarningAcknowledged" required aria-describedby="ipwarn" /> I have read the patent warning above.</label>
      <label className="check"><input type="checkbox" name="declOriginator" required /> I am the originator of this idea, or have the right to submit it.</label>
      <label className="check"><input type="checkbox" name="declNoConfidential" required /> It contains no confidential or third-party material.</label>
      <label className="check"><input type="checkbox" name="declLicence" required /> <span>I accept the <Link href="/legal/submission-licence" target="_blank">Submission Licence</Link> (draft v0.1). I keep ownership of my idea.</span></label>
    </fieldset>
    <p><button className="btn" disabled={busy || !signedIn} aria-describedby="submit-why">{busy ? 'Sending…' : 'Submit for moderation'}</button></p>
    <p id="submit-why" className="small muted">{!signedIn ? 'The button is off because you are not signed in.' : 'What happens next: a moderator checks it, then it appears in New Ideas, ranked by votes only.'}</p>
    <p role="status">{msg}</p>
  </form>)
}
