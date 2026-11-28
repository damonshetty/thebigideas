import { pageMeta } from '@/lib/seo'
import { Breadcrumbs } from '../seo-ui'
import Link from 'next/link'
import { headers } from 'next/headers'
import { db } from '@/lib/payload'
import { searchIdeas, normaliseQuery, type Hit } from '@/lib/search'
import { limit, clientIp } from '@/lib/ratelimit'
export const metadata = pageMeta({ path: '/search', title: 'Search ideas', description: 'Search The Big Ideas by name, other names or a rough spelling.', alwaysNoindex: true })
export const dynamic = 'force-dynamic'
export default async function Search({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const q = normaliseQuery((await searchParams).q)
  let hits: Hit[] = [], limited = false
  if (q.length >= 2) {
    limited = !(await limit(`search:${clientIp(await headers())}`, 60, 60))
    if (!limited) hits = await searchIdeas(((await db()).db as any).pool, q)
  }
  return (<div><Breadcrumbs crumbs={[{ name: 'Search' }]} here='/search' /><h1>Search ideas</h1>
    <form role="search" action="/search" className="searchbar">
      <label htmlFor="q" className="sr-only">Search ideas</label>
      <input id="q" name="q" type="search" defaultValue={q} placeholder="Try a name, a nickname, a rough spelling, or other words for it" maxLength={80} />
      <button className="btn">Search</button>
    </form>
    {limited ? <p role="status">Too many searches. Please wait a minute.</p>
      : q.length < 2 ? <p className="muted">Type at least 2 letters. Close spellings, other names, and different words for the same idea also work.</p>
      : hits.length === 0 ? <p role="status">No ideas match &ldquo;{q}&rdquo;. Check the spelling or try another name for it.</p>
      : <><p role="status" className="muted">{hits.length} result{hits.length === 1 ? '' : 's'} for &ldquo;{q}&rdquo;</p>
        <ul className="results">{hits.map((h) => <li key={h.slug}>
          <Link href={`/idea/${h.slug}`}>{h.title}</Link>{h.isExample &&  <span className="tag example">EXAMPLE</span>}
          {h.matchedAlias && <span className="small muted"> (also known as {h.matchedAlias})</span>}
          {h.summary && <p className="small muted">{h.summary}</p>}</li>)}</ul></>}
  </div>)
}
