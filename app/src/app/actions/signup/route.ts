import { NextRequest, NextResponse } from 'next/server'
import { guard } from '@/lib/guard'
import { siteConfig } from '@/lib/siteConfig'
import { verifyTurnstile } from '@/lib/turnstile'
import { portfolioGuard } from '@/lib/portfolio'
const on = (v: any) => v === 'on' || v === true
export async function POST(req: NextRequest) {
  const off = portfolioGuard(req); if (off) return off
  const { p, ip, res } = await guard(req, 'signup', false); if (res) return res
  const b = await req.json()
  if (!(await verifyTurnstile(b['cf-turnstile-response'], ip))) return new NextResponse('Bot check failed.', { status: 400 })
  if (!on(b.ageConfirmed)) return new NextResponse(`You must confirm you are ${siteConfig.minAge} or older.`, { status: 400 })
  if (!['13-17', '18+'].includes(b.ageBand)) return new NextResponse('Please choose your age group.', { status: 400 })
  if (!on(b.termsAccepted)) return new NextResponse('Please accept the Terms.', { status: 400 })
  const email = String(b.email || '').trim().toLowerCase(), password = String(b.password || ''), displayName = String(b.displayName || '').trim().slice(0, 40)
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return new NextResponse('Please enter a valid email.', { status: 400 })
  if (password.length < 10) return new NextResponse('Password must be at least 10 characters.', { status: 400 })
  if (!displayName) return new NextResponse('Please choose a display name.', { status: 400 })
  try {
    await p.create({ collection: 'users', overrideAccess: true, data: { email, password, displayName, roles: ['member'],
      ageConfirmedMin: siteConfig.minAge, ageBand: b.ageBand, ageConfirmedAt: new Date().toISOString(), termsVersion: 'draft-0.1' } as any })
  } catch {
    // Do not reveal whether the email already exists
  }
  return NextResponse.json({ ok: true })
}
