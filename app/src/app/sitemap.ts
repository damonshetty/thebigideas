import { whoInventedIndexable } from '@/lib/whoInvented'
import { methodPath } from '@/lib/methodVersion'
import type { MetadataRoute } from 'next'
import fs from 'node:fs/promises'
import path from 'node:path'
import { db, SITE } from '@/lib/payload'
import { legalTitles as titles } from '@/lib/legal'
import { sitemapStaticPaths } from '@/lib/sitemapPaths'
import { portfolioMode } from '@/lib/portfolio'
export const dynamic = 'force-dynamic'
/** Indexable pages only, each with a real lastmod. Not submitted anywhere until launch (robots.txt still disallows everything).
 *  Left out: /submit, auth/account/search/staff pages, EXAMPLE-only or empty categories, EXAMPLE ideas. See docs/LAUNCH-INDEXING.md. */
const latest = (ds: (string | undefined | null)[]) => ds.filter(Boolean).sort().pop() as string | undefined
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const p = await db()
  const cats = (await p.find({ collection: 'categories', where: { status: { equals: 'live' } }, limit: 500, overrideAccess: false })).docs as any[]
  const ideas = (await p.find({ collection: 'ideas', where: { and: [{ status: { equals: 'published' } }, { isExample: { not_equals: true } }] }, limit: 5000, depth: 0, overrideAccess: false })).docs as any[]
  const methods = (await p.find({ collection: 'method-versions', where: { status: { in: ['trial', 'approved', 'retired'] } }, limit: 200, depth: 0, overrideAccess: false })).docs as any[]
  const u = (x: string, d?: string) => ({ url: x === '/' ? SITE.replace(/\/$/, '') : `${SITE.replace(/\/$/, '')}${x}`, ...(d ? { lastModified: d } : {}) })
  const catIdeas = (c: any) => ideas.filter((i) => (i.categories ?? []).map((x: any) => String(x?.id ?? x)).includes(String(c.id)))
  const realCats = cats.filter((c) => catIdeas(c).length > 0)
  const methodMod = latest(methods.map((m) => m.updatedAt))
  // List pages show ideas and the method version, so they change when either does.
  const ideasMod = latest([...ideas.map((i) => i.updatedAt), methodMod])
  const fileMod = async (f: string) => { try { return (await fs.stat(f)).mtime.toISOString() } catch { return undefined } }
  const legal = await Promise.all(Object.keys(titles).map(async (s) => u(`/legal/${s}`, await fileMod(path.join(process.cwd(), 'content/legal', `${s}.md`)))))
  // In portfolio mode the ideas query above already returns only published, confirmed, non-EXAMPLE ideas (access rules).
  const fixed = sitemapStaticPaths({ portfolio: portfolioMode(), hasIdeas: ideas.length > 0 })
  return [...fixed.map((x) => u(x, x === '/method' ? methodMod : ideasMod)),
    u('/about', await fileMod(path.join(process.cwd(), 'src/app/(frontend)/about/page.tsx'))),
    ...realCats.map((c) => u(`/category/${c.slug}`, latest([c.updatedAt, ...catIdeas(c).map((i) => i.updatedAt)]))),
    ...methods.map((m) => u(methodPath(m.version), m.updatedAt)),
    ...ideas.map((i) => u(`/idea/${i.slug}`, i.updatedAt)), ...ideas.filter(whoInventedIndexable).map((i) => u(`/who-invented/${i.slug}`, i.updatedAt)), ...legal]
}
