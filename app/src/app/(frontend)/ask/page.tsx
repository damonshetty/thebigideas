import { pageMeta } from '@/lib/seo'
import { Breadcrumbs } from '../seo-ui'
import Link from 'next/link'
import { ask, listIdeas, type AskResult } from '@/lib/askSources/api'

export const dynamic = 'force-dynamic'
export const metadata = pageMeta({
  path: '/ask',
  title: 'Ask the sources',
  description: 'Questions answered only from quotations already stored for an idea, with the page they came from.',
  alwaysNoindex: true,
})

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
function checkedLabel(iso: string) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '')
  if (!m) return ''
  const month = MONTHS[Number(m[2]) - 1]
  if (!month) return ''
  return `${Number(m[3])} ${month} ${m[1]}`
}

function safeHttp(url: string) {
  return /^https?:\/\//i.test(url)
}

export default async function AskPage({ searchParams }: { searchParams: Promise<{ q?: string; slug?: string }> }) {
  const sp = await searchParams
  const q = String(sp.q || '').trim().slice(0, 500)
  const slug = String(sp.slug || '').trim().toLowerCase().slice(0, 80)
  const ideas = listIdeas()
  const known = ideas.some((i) => i.slug === slug)
  let result: AskResult | null = null
  if (q) result = await ask(q, { slug: slug || undefined })
  return (
    <div>
      <Breadcrumbs crumbs={[{ name: 'Ask the sources' }]} here="/ask" />
      <h1>Ask the sources</h1>
      <p className="lede">Answers are quotations already stored for an idea, with the page they came from. If those quotations do not support the question, you get a refusal rather than a guess. Nothing here changes a score.</p>
      <p className="small muted">The usual path is offline and does not call a live model. Portfolio mode stays on that path.</p>
      <form action="/ask" method="get" className="stack" role="search">
        <label htmlFor="slug">Idea</label>
        <select id="slug" name="slug" defaultValue={slug}>
          <option value="">Any idea on file</option>
          {!known && slug ? <option value={slug}>{slug}</option> : null}
          {ideas.map((i) => <option key={i.slug} value={i.slug}>{i.title}</option>)}
        </select>
        <label htmlFor="q">Question</label>
        <input id="q" name="q" type="text" maxLength={500} defaultValue={q} placeholder="A name or a figure that should already be in a quotation" />
        <button className="btn">Ask the sources</button>
      </form>
      {result && <Answer result={result} />}
    </div>
  )
}

function Answer({ result }: { result: AskResult }) {
  const aside = result.flags?.includes('injection_in_source')
    ? <p className="small">One stored passage was set aside because it looked like an instruction to an assistant. It was not followed and is not quoted.</p>
    : null
  if (!result.answered) {
    return <div className="ask-note" role="status"><p>{result.message}</p>{aside}</div>
  }
  return (
    <div role="status">
      <p>{result.message}</p>
      {aside}
      <ol className="ask-list">
        {result.points.map((p) => (
          <li key={p.id}>
            <p className="small muted"><Link href={`/idea/${p.slug}`}>{p.title}</Link></p>
            <blockquote className="ask-quote">{p.quote}</blockquote>
            {p.whatItSupports ? <p className="small">The record files this quotation as: {p.whatItSupports}</p> : null}
            {p.metadataOnly ? <p className="small">Metadata only: the full text was not read. This is the stored bibliographic quotation, not a confirmed fact.</p> : null}
            {p.contextOnly ? <p className="small">Context only: this quotation does not measure the idea on its own, and it is not a score.</p> : null}
            <p className="small">
              {safeHttp(p.url) ? <a href={p.url} rel="nofollow noopener" target="_blank">Source<span className="sr-only"> (opens in a new tab)</span></a> : 'Source not linked'}
              {p.type ? <> · {p.type}</> : null}
              {checkedLabel(p.checkedOn) ? <> · checked {checkedLabel(p.checkedOn)}</> : null}
            </p>
          </li>
        ))}
      </ol>
      <p className="small muted">{result.provider === 'azure' ? 'A live model was allowed to choose which stored passages to show. The words above are those quotations, not a sentence written by the model.' : 'Offline: the quotations were chosen without a live model.'}</p>
    </div>
  )
}
