import type { MetadataRoute } from 'next'
import { db, SITE } from '@/lib/payload'
import { legalTitles as titles } from '@/lib/legal'
export const dynamic = 'force-dynamic'
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const p = await db()
  const cats = (await p.find({ collection: 'categories', where: { status: { equals: 'live' } }, limit: 500, overrideAccess: false })).docs as any[]
  const ideas = (await p.find({ collection: 'ideas', where: { and: [{ status: { equals: 'published' } }, { isExample: { not_equals: true } }] }, limit: 5000, overrideAccess: false })).docs as any[]
  const u = (x: string, d?: string) => ({ url: `${SITE}${x}`, lastModified: d })
  return [u('/'), u('/ranking'), u('/peoples-rank'), u('/new-ideas'), u('/method'), u('/submit'),
    ...cats.map((c) => u(`/category/${c.slug}`, c.updatedAt)), ...ideas.map((i) => u(`/idea/${i.slug}`, i.updatedAt)),
    ...Object.keys(titles).map((s) => u(`/legal/${s}`))]
}
