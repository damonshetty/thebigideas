/** Idempotent: `npx payload run src/import-research.ts`. Loads research/*.csv as DRAFT ideas + facts + leads. Never scores, never publishes. */
import fs from 'node:fs'
import path from 'node:path'
import { getPayload } from 'payload'
import config from './payload.config'
import { creditsFor, flaggedAsLead, isFlagged, mapFact, mapLead, parseCsv, slugify, typeFor, type FactIn } from './lib/researchImport'
if (process.env.NODE_ENV === 'production') { console.error('refusing to run with NODE_ENV=production'); process.exit(1) }
const p = await getPayload({ config })
const dir = process.env.RESEARCH_DIR || path.resolve(process.cwd(), '../research')
const read = (f: string) => parseCsv(fs.readFileSync(path.join(dir, f), 'utf8'))
const cands = read('candidates.csv'), facts = read('facts.csv') as unknown as FactIn[], leads = read('leads.csv')
const n = { ideasCreated: 0, ideasExisting: 0, factsCreated: 0, factsExisting: 0, factsSkipped: {} as Record<string, number>, leadsCreated: 0, leadsExisting: 0, sharedCredit: [] as string[], publishedTouched: 0 }
const cats = new Map(((await p.find({ collection: 'categories', limit: 100 })).docs as any[]).map((c) => [c.slug, c.id]))
const ideaId = new Map<string, any>()
for (const c of cands) {
  const slug = slugify(c.idea)
  let doc: any = (await p.find({ collection: 'ideas', where: { slug: { equals: slug } }, limit: 1 })).docs[0]
  if (!doc) {
    if (!cats.has(c.category_slug)) throw new Error(`unknown category ${c.category_slug}`)
    doc = await p.create({ collection: 'ideas', data: { title: c.idea, slug, type: typeFor(c.category_slug), categories: [cats.get(c.category_slug)], status: 'draft', isExample: false } as any })
    n.ideasCreated++
  } else { n.ideasExisting++; if (doc.status === 'published') n.publishedTouched++ }
  ideaId.set(c.idea, doc.id)
  const cr = creditsFor(c.idea, facts)
  if (cr && doc.status !== 'published' && !(doc.credits?.length)) { await p.update({ collection: 'ideas', id: doc.id, data: cr as any }); n.sharedCredit.push(c.idea) }
  else if (cr) n.sharedCredit.push(c.idea)
}
const upsert = async (collection: 'facts' | 'leads', data: any) => {
  const ex = (await p.find({ collection, where: { importKey: { equals: data.importKey } }, limit: 1 })).docs[0]
  if (ex) return false
  await p.create({ collection, data }); return true
}
for (const f of facts) {
  const id = ideaId.get(f.idea); if (!id) { n.factsSkipped['idea not in candidates'] = (n.factsSkipped['idea not in candidates'] ?? 0) + 1; continue }
  const m = mapFact(f)
  if ('skip' in m) {
    n.factsSkipped[m.skip!] = (n.factsSkipped[m.skip!] ?? 0) + 1
    if (isFlagged(f as any)) (await upsert('leads', { ...flaggedAsLead(f), idea: id })) ? n.leadsCreated++ : n.leadsExisting++
    continue
  }
  ;(await upsert('facts', { ...m.data, idea: id })) ? n.factsCreated++ : n.factsExisting++
}
for (const l of leads) (await upsert('leads', { ...mapLead(l), idea: ideaId.get(l.idea) ?? null })) ? n.leadsCreated++ : n.leadsExisting++
console.log(JSON.stringify(n, null, 1))
process.exit(0)
