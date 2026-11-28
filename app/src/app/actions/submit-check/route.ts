import { headers } from 'next/headers'
import { db } from '@/lib/payload'
import { portfolioGuard } from '@/lib/portfolio'
import { clientIp, limit } from '@/lib/ratelimit'
import { submissionDeps } from '@/lib/submissions/hooks'
import { reviewSubmission } from '@/lib/submissions/review.mjs'

const NOINDEX = { 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow' }

/** Read-only check for the submit form. Nothing is saved. Unpublished submissions are not listed. */
export async function POST(req: Request) {
  const off = portfolioGuard(req)
  if (off) return off
  if (!(await limit(`submit-check:${clientIp(await headers())}`, 30, 60))) {
    return Response.json({ error: 'rate' }, { status: 429, headers: NOINDEX })
  }
  let body: { title?: unknown; description?: unknown; link?: unknown }
  try {
    body = await req.json()
  } catch {
    return Response.json({ error: 'bad' }, { status: 400, headers: NOINDEX })
  }
  const pool = ((await db()).db as { pool: { query: (sql: string, args?: unknown[]) => Promise<{ rows: any[] }> } }).pool
  let review
  try {
    review = await reviewSubmission(
      { title: body?.title, description: body?.description, link: body?.link },
      await submissionDeps(pool),
    )
  } catch {
    review = await reviewSubmission({ title: body?.title, description: body?.description, link: body?.link })
  }
  return Response.json(review.publicView, { headers: NOINDEX })
}
