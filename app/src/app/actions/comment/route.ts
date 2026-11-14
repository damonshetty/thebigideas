import { NextRequest, NextResponse } from 'next/server'
import { guard } from '@/lib/guard'
import { isStaff } from '@/lib/access'
import { commentMode } from '@/lib/moderation'
import { portfolioGuard } from '@/lib/portfolio'
export async function POST(req: NextRequest) {
  const off = portfolioGuard(req); if (off) return off
  const { p, user, res } = await guard(req, 'comment'); if (res) return res
  const { ideaId, parentId, body } = await req.json()
  const text = String(body || '').trim()
  if (text.length < 2 || text.length > 4000) return new NextResponse('Comments must be 2 to 4,000 characters.', { status: 400 })
  const idea = (await p.findByID({ collection: 'ideas', id: ideaId, overrideAccess: false, user, disableErrors: true })) as any
  if (!idea || idea.status !== 'published') return new NextResponse('Not found', { status: 404 })
  if (parentId) {
    const parent = (await p.findByID({ collection: 'comments', id: parentId, overrideAccess: false, user, disableErrors: true })) as any
    if (!parent || (parent.idea?.id ?? parent.idea) !== idea.id) return new NextResponse('Reply target not found', { status: 400 })
  }
  // Pre-moderate a member's first N comments; after that, post-moderate (publish now, still reviewable/reportable).
  const approved = (await p.count({ collection: 'comments', where: { and: [{ user: { equals: user.id } }, { status: { equals: 'published' } }] } })).totalDocs
  const mode = commentMode(user, approved, isStaff(user))
  const status = mode === 'post' ? 'published' : 'pending'
  await p.create({ collection: 'comments', overrideAccess: true, data: { user: user.id, idea: idea.id, parent: parentId || undefined,
    body: text, moderationMode: mode, status } as any })
  return NextResponse.json({ ok: true, status })
}
