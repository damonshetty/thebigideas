import { NextRequest, NextResponse } from 'next/server'
import { guard } from '@/lib/guard'
import { siteConfig } from '@/lib/siteConfig'
import { accountOldEnough } from '@/lib/votes'
import { portfolioGuard } from '@/lib/portfolio'
export async function POST(req: NextRequest) {
  const off = portfolioGuard(req); if (off) return off
  const { p, user, res } = await guard(req, 'vote'); if (res) return res
  if (!accountOldEnough(user.createdAt, siteConfig.minAccountAgeHours))
    return new NextResponse(`New accounts can vote after ${siteConfig.minAccountAgeHours} hours.`, { status: 403 })
  const { ideaId } = await req.json()
  const idea = (await p.findByID({ collection: 'ideas', id: ideaId, overrideAccess: false, user, disableErrors: true })) as any
  if (!idea || idea.status !== 'published') return new NextResponse('Not found', { status: 404 })
  try { await p.create({ collection: 'votes', data: { user: user.id, idea: idea.id } as any, overrideAccess: false, user }) }
  catch { return new NextResponse('Already voted', { status: 409 }) }
  return NextResponse.json({ ok: true })
}
