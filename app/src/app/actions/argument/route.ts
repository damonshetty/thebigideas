import { NextRequest, NextResponse } from 'next/server'
import { guard } from '@/lib/guard'
import { portfolioGuard } from '@/lib/portfolio'
/** Members add an Opinion point to an idea's For / Against panel. Always held for a moderator; never shown as fact. */
export async function POST(req: NextRequest) {
  const off = portfolioGuard(req); if (off) return off
  const { p, user, res } = await guard(req, 'argument'); if (res) return res
  const { ideaId, side, text } = await req.json()
  const t = String(text || '').trim()
  if (!['for', 'against'].includes(side)) return new NextResponse('Choose For or Against.', { status: 400 })
  if (t.length < 10 || t.length > 280) return new NextResponse('Points must be 10 to 280 characters.', { status: 400 })
  const idea = (await p.findByID({ collection: 'ideas', id: ideaId, overrideAccess: false, user, disableErrors: true })) as any
  if (!idea || idea.status !== 'published') return new NextResponse('Not found', { status: 404 })
  await p.create({ collection: 'arguments', overrideAccess: true, data: { idea: idea.id, side, kind: 'opinion', text: t, user: user.id,
    status: 'pending' } as any })
  return NextResponse.json({ ok: true, status: 'pending' })
}
