import { NextRequest, NextResponse } from 'next/server'
import { guard } from '@/lib/guard'
import { deleteAccount } from '@/lib/account'
export async function POST(req: NextRequest) {
  const { p, user, res } = await guard(req, 'deleteAccount', true); if (res) return res
  const b = await req.json().catch(() => ({}))
  if (b.confirm !== 'DELETE') return new NextResponse('Type DELETE to confirm.', { status: 400 })
  try { await p.login({ collection: 'users', data: { email: user.email, password: String(b.password || '') } }) }
  catch { return new NextResponse('Password is not right.', { status: 403 }) }
  try {
    const summary = await deleteAccount((p.db as any).pool, Number(user.id))
    const r = NextResponse.json({ ok: true, summary })
    r.cookies.set('payload-token', '', { path: '/', maxAge: 0 })
    return r
  } catch (e: any) {
    if (e?.code === 'STAFF') return new NextResponse(e.message, { status: 403 })
    return new NextResponse('Sorry, that did not work. Nothing was deleted.', { status: 500 })
  }
}
