import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/payload'
const LICENCE_VERSION = 'draft-0.1'
export async function POST(req: NextRequest) {
  const p = await db()
  const { user } = await p.auth({ headers: req.headers })
  if (!user) return new NextResponse('Sign in required', { status: 401 })
  const b = await req.json()
  const on = (k: string) => b[k] === 'on' || b[k] === true
  if (!(on('declOriginator') && on('declNoConfidential') && on('declLicence') && on('ipWarningAcknowledged')))
    return new NextResponse('Please tick every declaration.', { status: 400 })
  try {
    await p.create({ collection: 'submissions', overrideAccess: false, user, data: {
      submitter: user.id, title: String(b.title || '').slice(0, 120), description: String(b.description || '').slice(0, 5000),
      category: b.category ? Number(b.category) : undefined, link: b.link || undefined,
      declOriginator: true, declNoConfidential: true, declLicence: true, ipWarningAcknowledged: true,
      licenceVersion: LICENCE_VERSION, licenceAcceptedAt: new Date().toISOString() } as any })
  } catch (e: any) { return new NextResponse('Could not save: please check the fields.', { status: 400 }) }
  return NextResponse.json({ ok: true })
}
