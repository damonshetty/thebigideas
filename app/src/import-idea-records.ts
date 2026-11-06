/** Idempotent: `npx payload run src/import-idea-records.ts`. Loads research/ideas/*.json as DRAFT ideas + unconfirmed facts + leads. Never scores, never publishes, never confirms. */
import path from 'node:path'
import { getPayload } from 'payload'
import config from './payload.config'
import { currentSummary, importableFacts, importableLeads, loadRecords, mapSourceToFact, mapSourceToLead, validateRecord } from './lib/ideaRecords'
if (process.env.NODE_ENV === 'production') { console.error('refusing to run with NODE_ENV=production'); process.exit(1) }
const p = await getPayload({ config })
const dir = process.env.IDEA_RECORDS_DIR || path.resolve(process.cwd(), '../research/ideas')
const records = loadRecords(dir)
const n = { ideasCreated: 0, ideasExisting: 0, ideasSkippedPublished: 0, factsCreated: 0, factsExisting: 0, factsSkipped: {} as Record<string, number>, leadsCreated: 0, leadsExisting: 0, validationErrors: [] as string[] }
const cats = new Map(((await p.find({ collection: 'categories', limit: 100, pagination: false })).docs as any[]).map((c) => [c.slug, c.id]))
for (const r of records) {
  const errors = validateRecord(r)
  if (errors.length) { n.validationErrors.push(`${r.slug}: ${errors.join('; ')}`); continue }
  if (!cats.has(r.category_slug)) { n.validationErrors.push(`${r.slug}: unknown category ${r.category_slug}`); continue }
  let doc: any = (await p.find({ collection: 'ideas', where: { slug: { equals: r.slug } }, limit: 1 })).docs[0]
  const summary = currentSummary(r)
  if (!doc) {
    doc = await p.create({ collection: 'ideas', data: {
      title: r.title, slug: r.slug, type: r.type, categories: [cats.get(r.category_slug)],
      status: 'draft', isExample: false, ...(summary ? { summary } : {}),
    } as any })
    n.ideasCreated++
  } else {
    n.ideasExisting++
    if (doc.status === 'published' || doc.isExample) { n.ideasSkippedPublished++; continue }
    const patch: any = {}
    if (doc.title !== r.title) patch.title = r.title
    if (doc.type !== r.type) patch.type = r.type
    if (summary && (doc.summary || '').trim() !== summary) patch.summary = summary
    const catIds = (doc.categories || []).map((c: any) => (typeof c === 'object' ? c.id : c))
    if (!catIds.includes(cats.get(r.category_slug))) patch.categories = [cats.get(r.category_slug), ...catIds]
    if (Object.keys(patch).length) await p.update({ collection: 'ideas', id: doc.id, data: patch })
  }
  const upsert = async (collection: 'facts' | 'leads', data: any) => {
    const ex = (await p.find({ collection, where: { importKey: { equals: data.importKey } }, limit: 1 })).docs[0]
    if (ex) return false
    await p.create({ collection, data }); return true
  }
  for (const s of importableFacts(r)) {
    const m = mapSourceToFact(r.slug, s)
    if ('skip' in m) { n.factsSkipped[m.skip!] = (n.factsSkipped[m.skip!] ?? 0) + 1; continue }
    ;(await upsert('facts', { ...m.data, idea: doc.id })) ? n.factsCreated++ : n.factsExisting++
  }
  for (const s of importableLeads(r)) {
    const data = { ...mapSourceToLead(r.slug, s), idea: doc.id }
    ;(await upsert('leads', data)) ? n.leadsCreated++ : n.leadsExisting++
  }
}
console.log(JSON.stringify(n, null, 1))
if (n.validationErrors.length) process.exit(1)
process.exit(0)
