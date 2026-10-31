import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/payload'
export async function POST(req: NextRequest) {
  const p = await db()
  const { user } = await p.auth({ headers: req.headers })
  if (!user) return new NextResponse('Sign in required', { status: 401 })
  const { ideaId } = await req.json()
  const idea = await p.findByID({ collection: 'ideas', id: ideaId, overrideAccess: false, user, disableErrors: true }) as any
  if (!idea || idea.status !== 'published') return new NextResponse('Not found', { status: 404 })
  try { await p.create({ collection: 'votes', data: { user: user.id, idea: idea.id } as any, overrideAccess: false, user }) }
  catch { return new NextResponse('Already voted', { status: 409 }) }
  return NextResponse.json({ ok: true })
}
