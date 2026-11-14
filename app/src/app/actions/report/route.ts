import { NextRequest, NextResponse } from 'next/server'
import { guard } from '@/lib/guard'
import { verifyTurnstile } from '@/lib/turnstile'
import { portfolioGuard } from '@/lib/portfolio'
const T = ['ideas', 'comments', 'submissions', 'arguments', 'facts'], R = ['illegal', 'ip', 'defamation', 'personal_data', 'spam', 'other']
export async function POST(req: NextRequest) {
  const off = portfolioGuard(req); if (off) return off
  const { p, user, ip, res } = await guard(req, 'report', false); if (res) return res
  const b = await req.json()
  if (!user && !(await verifyTurnstile(b['cf-turnstile-response'], ip))) return new NextResponse('Bot check failed.', { status: 400 })
  if (!T.includes(b.targetCollection) || !R.includes(b.reason) || !/^\d+$/.test(String(b.targetId))) return new NextResponse('Invalid report.', { status: 400 })
  // Facts: only confirmed public facts on a published idea. Only content on a published idea can be reported (drafts are staff-only previews)
  if (b.targetCollection !== 'submissions') {
    const t: any = await p.findByID({ collection: b.targetCollection, id: b.targetId, depth: 0, overrideAccess: true, disableErrors: true })
    const ideaId = b.targetCollection === 'ideas' ? t?.id : t?.idea
    const idea: any = ideaId ? await p.findByID({ collection: 'ideas', id: ideaId, depth: 0, overrideAccess: true, disableErrors: true }) : null
    if (!t || (b.targetCollection === 'facts' && t.status !== 'confirmed') || idea?.status !== 'published') return new NextResponse('Not found', { status: 404 })
  }
  await p.create({ collection: 'reports', overrideAccess: true, data: { targetCollection: b.targetCollection, targetId: String(b.targetId),
    reason: b.reason, details: String(b.details || '').slice(0, 2000), reporter: user?.id } as any })
  return NextResponse.json({ ok: true })
}
