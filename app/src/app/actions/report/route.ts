import { NextRequest, NextResponse } from 'next/server'
import { guard } from '@/lib/guard'
import { verifyTurnstile } from '@/lib/turnstile'
const T = ['ideas', 'comments', 'submissions', 'arguments'], R = ['illegal', 'ip', 'defamation', 'personal_data', 'spam', 'other']
export async function POST(req: NextRequest) {
  const { p, user, ip, res } = await guard(req, 'report', false); if (res) return res
  const b = await req.json()
  if (!user && !(await verifyTurnstile(b['cf-turnstile-response'], ip))) return new NextResponse('Bot check failed.', { status: 400 })
  if (!T.includes(b.targetCollection) || !R.includes(b.reason) || !/^\d+$/.test(String(b.targetId))) return new NextResponse('Invalid report.', { status: 400 })
  await p.create({ collection: 'reports', overrideAccess: true, data: { targetCollection: b.targetCollection, targetId: String(b.targetId),
    reason: b.reason, details: String(b.details || '').slice(0, 2000), reporter: user?.id } as any })
  return NextResponse.json({ ok: true })
}
