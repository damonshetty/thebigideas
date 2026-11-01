import type { Metadata } from 'next'
import { SITE } from '@/lib/payload'
/** Site-wide SEO helpers. Indexing stays OFF (layout robots + X-Robots-Tag + robots.txt) until Damon approves launch; see docs/LAUNCH-INDEXING.md. */
export const SITE_NAME = 'The Big Ideas'
export const SEP = ' | '
export const OG_IMAGE = '/og.png'
/** Operator not decided yet (TODO.md): never invent a name. */
export const OPERATOR_PLACEHOLDER = '[Operator name to be confirmed]'
export const desc = (s: string) => { const t = s.replace(/\s+/g, ' ').trim(); return t.length <= 158 ? t : t.slice(0, 155).replace(/\s+\S*$/, '') + '…' }
/** Per-page metadata: unique description, self-referencing canonical (clean path, no query), Open Graph + Twitter.
 *  `alwaysNoindex` marks pages that stay noindex even after launch (search results, auth, account, staff). */
export function pageMeta(o: { path: string; title: string | { absolute: string }; description: string; type?: 'website' | 'article'; alwaysNoindex?: boolean }): Metadata {
  const d = desc(o.description), t = typeof o.title === 'string' ? o.title : o.title.absolute
  const m: Metadata = {
    title: o.title, description: d, alternates: { canonical: o.path },
    openGraph: { type: o.type ?? 'website', siteName: SITE_NAME, title: t, description: d, url: o.path, locale: 'en_GB', images: [{ url: OG_IMAGE, width: 1200, height: 630, alt: 'The Big Ideas: the best ideas, ranked' }] },
    twitter: { card: 'summary_large_image', title: t, description: d, images: [OG_IMAGE] },
  }
  if (o.alwaysNoindex) m.robots = { index: false, follow: true, googleBot: { index: false, follow: true } }
  return m
}
export const abs = (p: string) => new URL(p, SITE).toString()
export type Crumb = { name: string; path?: string }
export const breadcrumbLd = (crumbs: Crumb[], here: string) => ({
  '@context': 'https://schema.org', '@type': 'BreadcrumbList',
  itemListElement: crumbs.map((c, n) => ({ '@type': 'ListItem', position: n + 1, name: c.name, item: abs(c.path ?? here) })),
})
export const websiteLd = () => ({ '@context': 'https://schema.org', '@type': 'WebSite', name: SITE_NAME, url: abs('/'), inLanguage: 'en-GB',
  potentialAction: { '@type': 'SearchAction', target: `${abs('/search')}?q={search_term_string}`, 'query-input': 'required name=search_term_string' } })
export const organizationLd = () => ({ '@context': 'https://schema.org', '@type': 'Organization', name: SITE_NAME, url: abs('/'), logo: abs('/favicon.svg') })
/** Article for an idea page, from sourced fields only. Deliberately no Rating/AggregateRating: the People's rank is opinion. */
export function ideaArticleLd(i: { title: string; slug: string; updatedAt?: string; createdAt?: string }, facts: { sourceUrl?: string }[]) {
  const cites = [...new Set(facts.map((f) => f.sourceUrl).filter((u): u is string => !!u && /^https?:\/\//.test(u)))]
  return { '@context': 'https://schema.org', '@type': 'Article', headline: i.title.slice(0, 110), url: abs(`/idea/${i.slug}`), mainEntityOfPage: abs(`/idea/${i.slug}`),
    ...(i.updatedAt ? { dateModified: i.updatedAt } : {}), ...(i.createdAt ? { datePublished: i.createdAt } : {}),
    publisher: { '@type': 'Organization', name: SITE_NAME, url: abs('/') }, isPartOf: { '@type': 'WebSite', name: SITE_NAME, url: abs('/') },
    ...(cites.length ? { citation: cites } : {}) }
}
/** JSON for <script type="application/ld+json">, with "<" escaped so content can never close the tag. */
export const ldJson = (o: unknown) => JSON.stringify(o).replace(/</g, '\\u003c')
