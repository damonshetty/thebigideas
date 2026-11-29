import { NextRequest, NextResponse } from 'next/server'
import { guard } from '@/lib/guard'
import { portfolioGuard } from '@/lib/portfolio'
const LICENCE_VERSION = 'draft-0.1'
export async function POST(req: NextRequest) {
  const off = portfolioGuard(req); if (off) return off
  const { p, user, res } = await guard(req, 'submit'); if (res) return res
  const b = await req.json()
  const on = (k: string) => b[k] === 'on' || b[k] === true
  if (!(on('declOriginator') && on('declNoConfidential') && on('declLicence') && on('ipWarningAcknowledged')))
    return new NextResponse('Please tick every declaration.', { status: 400 })
  // Status, check notes and vectors are set by the submission hook. Client values for those are ignored.
  try {
    await p.create({ collection: 'submissions', overrideAccess: false, user, data: {
      submitter: user.id, title: String(b.title || '').slice(0, 120), description: String(b.description || '').slice(0, 5000),
      category: b.category ? Number(b.category) : undefined, link: b.link || undefined,
      declOriginator: true, declNoConfidential: true, declLicence: true, ipWarningAcknowledged: true,
      licenceVersion: LICENCE_VERSION, licenceAcceptedAt: new Date().toISOString() } as any })
  } catch { return new NextResponse('Could not save: please check the fields.', { status: 400 }) }
  return NextResponse.json({ ok: true })
}
