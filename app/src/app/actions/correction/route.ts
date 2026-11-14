import { NextRequest, NextResponse } from 'next/server'
import { guard } from '@/lib/guard'
import { verifyTurnstile } from '@/lib/turnstile'
import { isMinor } from '@/lib/moderation'
import { parseCorrection } from '@/lib/corrections'
import { portfolioGuard } from '@/lib/portfolio'
/** Suggest a source or correction for a confirmed public fact. Signed-in, verified accounts only (13+ at sign-up).
 *  CSRF: origin check in proxy.ts. Rate-limited (siteConfig.limits.correction) and Turnstile when enabled.
 *  Goes to the staff-only fact-corrections queue as pending. Never published, never emailed, never edits the fact. */
export async function POST(req: NextRequest) {
  const off = portfolioGuard(req); if (off) return off
  const { p, user, ip, res } = await guard(req, 'correction'); if (res) return res
  const b = await req.json().catch(() => ({}))
  if (!(await verifyTurnstile(b['cf-turnstile-response'], ip))) return new NextResponse('Bot check failed.', { status: 400 })
  if (!/^\d+$/.test(String(b.factId))) return new NextResponse('Not found', { status: 404 })
  const fact: any = await p.findByID({ collection: 'facts', id: b.factId, depth: 0, overrideAccess: true, disableErrors: true })
  const idea: any = fact ? await p.findByID({ collection: 'ideas', id: fact.idea, depth: 0, overrideAccess: true, disableErrors: true }) : null
  if (!fact || fact.status !== 'confirmed' || !['official', 'primary', 'secondary'].includes(fact.sourceType) || idea?.status !== 'published')
    return new NextResponse('Not found', { status: 404 })
  const v = parseCorrection(b); if (!v.ok) return new NextResponse(v.error, { status: 400 })
  await p.create({ collection: 'fact-corrections', overrideAccess: true, data: { fact: fact.id, user: user.id, sourceUrl: v.data.sourceUrl ?? undefined,
    note: v.data.note, fromMinor: isMinor(user), status: 'pending' } as any })
  return NextResponse.json({ ok: true })
}
