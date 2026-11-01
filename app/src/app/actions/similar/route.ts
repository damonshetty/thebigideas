import { headers } from 'next/headers'
import { db } from '@/lib/payload'
import { searchIdeas } from '@/lib/search'
import { clientIp, limit } from '@/lib/ratelimit'
/** "Similar ideas already listed" check for the submit form. Read-only, published ideas only, rate-limited. */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get('q') ?? ''
  if (!(await limit(`similar:${clientIp(await headers())}`, 60, 60))) return Response.json({ error: 'rate' }, { status: 429 })
  const hits = await searchIdeas(((await db()).db as any).pool, q, 5)
  return Response.json({ hits: hits.map((h) => ({ slug: h.slug, title: h.title, isExample: h.isExample })) }, { headers: { 'cache-control': 'no-store' } })
}
