/** Compare research/ideas/*.json with the local test database. Reports differences; never writes. */
import path from 'node:path'
import { getPayload } from 'payload'
import config from './payload.config'
import { compareRecord, loadRecords, validateRecord } from './lib/ideaRecords'
const p = await getPayload({ config })
const dir = process.env.IDEA_RECORDS_DIR || path.resolve(process.cwd(), '../research/ideas')
const records = loadRecords(dir)
const diffs: any[] = []
const errors: string[] = []
for (const r of records) {
  const v = validateRecord(r)
  if (v.length) errors.push(`${r.slug}: ${v.join('; ')}`)
  const idea: any = (await p.find({ collection: 'ideas', where: { slug: { equals: r.slug } }, limit: 1, depth: 1 })).docs[0]
  if (!idea) { diffs.push(...compareRecord(r, { missing: true })); continue }
  const facts = (await p.find({ collection: 'facts', where: { idea: { equals: idea.id } }, limit: 500, pagination: false, depth: 0 })).docs as any[]
  const leads = (await p.find({ collection: 'leads', where: { idea: { equals: idea.id } }, limit: 500, pagination: false, depth: 0 })).docs as any[]
  const category_slugs = (idea.categories || []).map((c: any) => (typeof c === 'object' ? c.slug : '')).filter(Boolean)
  diffs.push(...compareRecord(r, { title: idea.title, type: idea.type, status: idea.status, isExample: !!idea.isExample, summary: idea.summary, category_slugs, facts, leads }))
}
// Information only (never fails the check): draft ideas outside the launch records that still carry
// facts from the 1 Nov CSV pass (research/candidates.csv). Example seeds are skipped. Kept on purpose:
// they are unconfirmed, staff-only drafts and must be moved into a JSON record before any use.
const outside = (await p.find({ collection: 'ideas', where: { and: [{ slug: { not_in: records.map((r) => r.slug) } }, { isExample: { not_equals: true } }] }, limit: 500, pagination: false, depth: 0 })).docs as any[]
const legacyIdeasOutsideRecords: { slug: string; status: string; facts: number; confirmedFacts: number }[] = []
for (const idea of outside) {
  const f = (await p.find({ collection: 'facts', where: { idea: { equals: idea.id } }, limit: 500, pagination: false, depth: 0 })).docs as any[]
  if (f.length) legacyIdeasOutsideRecords.push({ slug: idea.slug, status: idea.status, facts: f.length, confirmedFacts: f.filter((x) => x.status === 'confirmed').length })
}
const orphans = diffs.filter((d) => String(d.field).startsWith('orphanFact:'))
const report = { records: records.length, differences: diffs.length, orphans: orphans.length, validationErrors: errors, diffs, legacyIdeasOutsideRecords: { note: 'Information only. Unconfirmed 1 Nov CSV facts on draft ideas outside the launch records; kept, not public.', count: legacyIdeasOutsideRecords.length, ideas: legacyIdeasOutsideRecords } }
console.log(JSON.stringify(report, null, 1))
if (errors.length || diffs.length || orphans.length) process.exit(2)
process.exit(0)
