'use client'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { priorArtLinks } from '@/lib/insights'
const Counter = ({ id, n, max }: { id: string; n: number; max: number }) =>
  <p id={id} className={`small counter${n > max * 0.9 ? ' near' : ''}`}>{n} of {max} characters{n >= max ? ' (limit reached)' : ''}</p>

type Category = { id: number; name: string; slug: string }
type Hit = { slug: string; title: string; kind: 'published' | 'new-ideas'; likelyDuplicate: boolean }
type Check = {
  closest: Hit[]
  likelyDuplicate: boolean
  missing: string[]
  suggestedCategory: { slug: string; name: string } | null
  personalData: boolean
}
const where = (kind: Hit['kind']) => kind === 'new-ideas' ? 'In New Ideas' : 'On the main list'

export default function SubmitForm({ categories, signedIn }: { categories: Category[]; signedIn: boolean }) {
  const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false)
  const [title, setTitle] = useState(''); const [desc, setDesc] = useState(''); const [link, setLink] = useState('')
  const [category, setCategory] = useState('')
  const [check, setCheck] = useState<Check | null>(null)
  useEffect(() => {
    const text = `${title} ${desc}`.trim()
    if (text.length < 3) { setCheck(null); return }
    const ctl = new AbortController()
    const t = setTimeout(async () => {
      try {
        const r = await fetch('/actions/submit-check', {
          method: 'POST', headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ title, description: desc, link }), signal: ctl.signal,
        })
        if (r.ok) setCheck(await r.json())
      } catch { /* a missed check does not block the form */ }
    }, 500)
    return () => { clearTimeout(t); ctl.abort() }
  }, [title, desc, link])
  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true)
    const body = Object.fromEntries(new FormData(e.currentTarget).entries())
    const r = await fetch('/actions/submit', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
    setBusy(false)
    setMsg(r.ok ? 'Thank you. Your idea is waiting for a moderator. We aim to review it within 7 days.' : r.status === 401 ? 'Please sign in to submit.' : (await r.text()) || 'Something went wrong.')
  }
  const art = priorArtLinks(title)
  const suggested = check?.suggestedCategory && categories.find((c) => c.slug === check.suggestedCategory?.slug)
  const missingSummary = check?.missing.includes('summary')
  const missingProblem = check?.missing.includes('problem')
  return (<form className="stack" onSubmit={onSubmit}>
    <div className="banner warn" id="ipwarn">
      <strong>Before you submit: patents.</strong> Publishing an idea publicly can stop you patenting it later, because a patent needs the invention to be new.
      <details><summary>Read more</summary><p>If you may want a patent, get professional advice before submitting. Ideas themselves are not protected by copyright; only your wording and images are.</p></details>
    </div>
    <label htmlFor="title">Idea title</label>
    <input id="title" name="title" type="text" required maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} aria-describedby="title-count title-hint" />
    <Counter id="title-count" n={title.length} max={120} />
    <p id="title-hint" className="small muted">One line that says what the idea is.</p>
    {check && <div className="similar" role="status" aria-live="polite">
      {check.likelyDuplicate
        ? <p className="small"><strong>This looks very close to an idea already on the site.</strong> A moderator will see that match. You can still submit. Nothing here rewrites your words.</p>
        : check.closest.length
          ? <p className="small"><strong>Similar ideas already listed.</strong> Check these first; a duplicate may be merged. This is only a check: you can still submit.</p>
          : <p className="small muted">No similar ideas found on this site.</p>}
      {check.closest.length > 0 && <ul className="small">{check.closest.map((h) => <li key={h.slug}><a href={`/idea/${h.slug}`} target="_blank" rel="noopener">{h.title}<span className="sr-only"> (opens in a new tab)</span></a> <span className="muted">({where(h.kind)})</span></li>)}</ul>}
    </div>}
    {(missingSummary || missingProblem) && <div className="similar" role="status">
      <p className="small"><strong>You may want to add:</strong> this does not block you, and your words stay as you typed them.</p>
      <ul className="small">
        {missingSummary && <li>A clear one-line title that says what the idea is.</li>}
        {missingProblem && <li>What problem it solves.</li>}
      </ul>
    </div>}
    {art.length > 0 && <details className="prior-art"><summary>Check prior art (patent searches)</summary>
      <p className="small">These open other websites with your title in the link. Nothing is sent until you click. This is not legal advice.</p>
      <ul className="small">{art.map((a) => <li key={a.name}><a href={a.url} target="_blank" rel="noopener noreferrer">{a.name}</a></li>)}</ul></details>}
    <label htmlFor="description">Describe it in plain words</label>
    <textarea id="description" name="description" rows={6} required maxLength={5000} value={desc} onChange={(e) => setDesc(e.target.value)} aria-describedby="desc-count desc-help" />
    <p id="desc-help" className="small muted">What it is, what problem it solves, and what is new about it. No personal details about other people.</p>
    <Counter id="desc-count" n={desc.length} max={5000} />
    {check?.personalData && <div className="banner warn" role="status"><strong>This looks like it includes a personal detail</strong>, such as an email address or a phone number. Take it out if you can. You can still send it, and a moderator will see it.</div>}
    <label htmlFor="category">Closest category (optional)</label>
    <select id="category" name="category" value={category} onChange={(e) => setCategory(e.target.value)}><option value="">Choose…</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
    {suggested && String(suggested.id) !== category && <p className="small suggest-cat">This looks closest to <strong>{suggested.name}</strong>. It is only a suggestion.
      <button type="button" className="btn ghost" onClick={() => setCategory(String(suggested.id))}>Use this category</button></p>}
    <label htmlFor="link">Link (optional)</label><input id="link" name="link" type="url" value={link} onChange={(e) => setLink(e.target.value)} />
    <fieldset className="decl"><legend>Declarations (all required)</legend>
      <label className="check"><input type="checkbox" name="ipWarningAcknowledged" required aria-describedby="ipwarn" /> I have read the patent warning above.</label>
      <label className="check"><input type="checkbox" name="declOriginator" required /> I am the originator of this idea, or have the right to submit it.</label>
      <label className="check"><input type="checkbox" name="declNoConfidential" required /> It contains no confidential or third-party material.</label>
      <label className="check"><input type="checkbox" name="declLicence" required /> <span>I accept the <Link href="/legal/submission-licence" target="_blank">Submission Licence</Link> (draft v0.1). I keep ownership of my idea.</span></label>
    </fieldset>
    <p><button className="btn" disabled={busy || !signedIn} aria-describedby="submit-why">{busy ? 'Sending…' : 'Submit for moderation'}</button></p>
    <p id="submit-why" className="small muted">{!signedIn ? 'The button is off because you are not signed in.' : 'What happens next: a moderator checks it, then it appears in New Ideas, ranked by votes only. The checks above do not publish it and do not reject it.'}</p>
    <p role="status">{msg}</p>
  </form>)
}
