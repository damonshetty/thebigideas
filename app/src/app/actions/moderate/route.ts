import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/payload'
import { isStaff } from '@/lib/access'
import { portfolioGuard } from '@/lib/portfolio'
const ALLOWED: Record<string, { field: string; values: string[] }> = {
  comments: { field: 'status', values: ['published', 'hidden', 'rejected'] },
  submissions: { field: 'moderationStatus', values: ['published', 'changes_requested', 'rejected'] },
  reports: { field: 'status', values: ['actioned', 'dismissed'] },
  arguments: { field: 'status', values: ['published', 'rejected', 'hidden'] },
  // Never edits the fact: 'used_as_lead' only records that staff will check the suggested source by hand.
  'fact-corrections': { field: 'status', values: ['used_as_lead', 'rejected'] },
}
export async function POST(req: NextRequest) {
  const off = portfolioGuard(req); if (off) return off
  const p = await db()
  const { user } = await p.auth({ headers: req.headers })
  if (!user || !isStaff(user as any)) return new NextResponse('Forbidden', { status: 403 })
  const f = await req.formData()
  const collection = String(f.get('collection')), id = String(f.get('id')), value = String(f.get('value')), note = String(f.get('note') || '')
  const rule = ALLOWED[collection]
  if (!rule || !rule.values.includes(value)) return new NextResponse('Bad request', { status: 400 })
  const extra: any = collection === 'submissions' ? { moderatorNotes: note } : collection === 'reports' ? { resolution: note } : collection === 'fact-corrections' ? { moderatorNotes: note, dealtAt: new Date().toISOString() } : {}
  const doc: any = await p.update({ collection: collection as any, id, data: { [rule.field]: value, ...extra }, user, overrideAccess: false, req: { user } as any })
  if ((collection === 'comments' || collection === 'arguments') && note) await p.create({ collection: 'moderation-log', overrideAccess: true, data: { targetCollection: collection, targetId: id, action: 'note', reason: note, moderator: user.id } as any })
  // Publishing a submission creates its New Ideas entry (People's votes only, never scored).
  if (collection === 'submissions' && value === 'published') {
    const exists = await p.find({ collection: 'ideas', where: { submission: { equals: doc.id } }, limit: 1 })
    if (!exists.docs.length) {
      const cat = (await p.find({ collection: 'categories', where: { kind: { equals: 'new-ideas' } }, limit: 1 })).docs[0]
      const slug = `${String(doc.title).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60)}-${doc.id}`
      await p.create({ collection: 'ideas', overrideAccess: true, data: { title: doc.title, slug, type: 'user_submitted', categories: cat ? [cat.id] : [],
        summary: String(doc.description).slice(0, 600), status: 'published', submission: doc.id } as any })
    }
  }
  return NextResponse.redirect(new URL('/moderation', req.url), 303)
}
