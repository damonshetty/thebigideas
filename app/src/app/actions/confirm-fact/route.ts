import { NextRequest, NextResponse } from 'next/server'
// CSRF: every /actions POST must come from this site's own origin (checked in src/proxy.ts), plus SameSite=Lax cookies.
import { db } from '@/lib/payload'
import { isStaff } from '@/lib/access'
import { portfolioGuard } from '@/lib/portfolio'
/** Staff confirm one fact after opening its source. Records who/when/note; the status change is written to the moderation log. */
export async function POST(req: NextRequest) {
  const off = portfolioGuard(req); if (off) return off
  const p = await db()
  const { user } = await p.auth({ headers: req.headers })
  if (!user || !isStaff(user as any)) return new NextResponse('Not found', { status: 404 })
  const f = await req.formData(), id = String(f.get('id') || ''), note = String(f.get('note') || '').trim().slice(0, 300), back = String(f.get('back') || '/data-quality')
  if (!/^\d+$/.test(id)) return new NextResponse('Invalid', { status: 400 })
  const fact: any = await p.findByID({ collection: 'facts', id, overrideAccess: true, disableErrors: true })
  if (!fact) return new NextResponse('Not found', { status: 404 })
  if (!['official', 'primary', 'secondary'].includes(fact.sourceType)) return new NextResponse('Leads cannot be confirmed. Only official, primary or secondary sources can be confirmed; leads stay staff-only.', { status: 400 })
  if (fact.status !== 'confirmed') await p.update({ collection: 'facts', id, user, overrideAccess: false, data: {
    status: 'confirmed', confirmedBy: user.id, confirmedAt: new Date().toISOString(), confirmNote: note || 'Source opened and checked'} as any })
  return NextResponse.redirect(new URL(back.startsWith('/') && !back.startsWith('//') ? back : '/data-quality', req.url), 303)
}
