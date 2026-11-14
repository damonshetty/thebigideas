import { NextRequest, NextResponse } from 'next/server'
import { guard } from '@/lib/guard'
import { portfolioGuard } from '@/lib/portfolio'
export async function POST(req: NextRequest) {
  const off = portfolioGuard(req); if (off) return off
  const { p, res } = await guard(req, 'reset', false); if (res) return res
  const { email } = await req.json()
  try { await p.forgotPassword({ collection: 'users', data: { email: String(email || '').trim().toLowerCase() }, req: req as any }) } catch {}
  return NextResponse.json({ ok: true }) // same answer either way
}
