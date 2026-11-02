import { headers } from 'next/headers'
import { db } from '@/lib/payload'
import { searchIdeas } from '@/lib/search'
import { clientIp, limit } from '@/lib/ratelimit'
import { similarPayload } from '@/lib/corrections'
/** "Similar ideas already listed" check for the submit form and search box. Advisory only, read-only,
 *  PUBLISHED ideas only (searchIdeas filters status), titles and links only, rate-limited per IP. */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get('q') ?? ''
  if (!(await limit(`similar:${clientIp(await headers())}`, 60, 60))) return Response.json({ error: 'rate' }, { status: 429 })
  const hits = await searchIdeas(((await db()).db as any).pool, q, 5)
  return Response.json({ hits: similarPayload(hits) }, { headers: { 'cache-control': 'no-store' } })
}
