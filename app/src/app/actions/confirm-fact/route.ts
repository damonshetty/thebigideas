import { NextRequest, NextResponse } from 'next/server'
// CSRF: Payload only accepts the auth cookie from allowed origins (see payload.config csrf), so cross-site posts are unauthenticated.
import { db } from '@/lib/payload'
import { isStaff } from '@/lib/access'
/** Staff confirm one fact after opening its source. Records who/when/note; the status change is written to the moderation log. */
export async function POST(req: NextRequest) {
  const p = await db()
  const { user } = await p.auth({ headers: req.headers })
  if (!user || !isStaff(user as any)) return new NextResponse('Not found', { status: 404 })
  const f = await req.formData(), id = String(f.get('id') || ''), note = String(f.get('note') || '').trim().slice(0, 300), back = String(f.get('back') || '/data-quality')
  if (!/^\d+$/.test(id)) return new NextResponse('Invalid', { status: 400 })
  const fact: any = await p.findByID({ collection: 'facts', id, overrideAccess: true, disableErrors: true })
  if (!fact) return new NextResponse('Not found', { status: 404 })
  if (fact.sourceType === 'lead') return new NextResponse('A lead cannot be confirmed. Find an official or primary source.', { status: 400 })
  if (fact.status !== 'confirmed') await p.update({ collection: 'facts', id, user, overrideAccess: false, data: {
    status: 'confirmed', confirmedBy: user.id, confirmedAt: new Date().toISOString(), confirmNote: note || 'Source opened and checked', checkedOn: new Date().toISOString().slice(0, 10) } as any })
  return NextResponse.redirect(new URL(back.startsWith('/') && !back.startsWith('//') ? back : '/data-quality', req.url), 303)
}
