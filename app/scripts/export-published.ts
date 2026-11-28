/**
 * Write deploy/published-content.json from the database named by DATABASE_URL
 * (or app/.env). Published, non-EXAMPLE ideas only, plus their facts and the
 * source URLs on those facts. Public method versions and categories are
 * included so the site has its catalogue. Users, emails and secrets are dropped.
 *
 *   npm run deploy:export
 *   npm run deploy:export -- --dry-run
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { catalogueProblem, catalogueSummary, type Catalogue, type FactRow, type SourceRow } from '../src/lib/deploy/catalogue'

const appDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dryRun = process.argv.includes('--dry-run')
const outFile = path.resolve(appDir, 'deploy/published-content.json')

function loadDotEnv() {
  const file = path.join(appDir, '.env')
  if (!fs.existsSync(file)) return
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    const match = /^([A-Z0-9_]+)=(.*)$/.exec(line.trim())
    if (match && process.env[match[1]] === undefined) process.env[match[1]] = match[2]
  }
}

loadDotEnv()
if (!process.env.DATABASE_URL) {
  console.error('deploy:export needs DATABASE_URL in the environment or in app/.env. Nothing was written.')
  process.exit(1)
}
if (!process.env.PAYLOAD_SECRET) process.env.PAYLOAD_SECRET = 'export-only-not-a-site-secret'

const { getPayload } = await import('payload')
const { default: config } = await import('@payload-config')
const payload = await getPayload({ config })

const idOf = (value: unknown) => (value && typeof value === 'object' ? (value as { id?: number | string }).id : value) as number | string | undefined
const text = (value: unknown) => (value == null || value === '' ? undefined : String(value))

const methods = await payload.find({ collection: 'method-versions', where: { status: { in: ['trial', 'approved', 'retired'] } }, limit: 100, depth: 0, overrideAccess: true, pagination: false })
const categories = await payload.find({ collection: 'categories', limit: 200, depth: 0, overrideAccess: true, pagination: false })
const ideas = await payload.find({
  collection: 'ideas',
  where: { and: [{ status: { equals: 'published' } }, { isExample: { not_equals: true } }] },
  limit: 500,
  depth: 0,
  overrideAccess: true,
  pagination: false,
})
const ideaIds = ideas.docs.map((doc) => doc.id)
const facts = ideaIds.length
  ? await payload.find({ collection: 'facts', where: { idea: { in: ideaIds } }, limit: 5000, depth: 0, overrideAccess: true, pagination: false })
  : { docs: [] }

const methodVersion = new Map(methods.docs.map((doc) => [String(doc.id), String(doc.version)]))
const categorySlug = new Map(categories.docs.map((doc) => [String(doc.id), String(doc.slug)]))
const ideaSlug = new Map(ideas.docs.map((doc) => [String(doc.id), String(doc.slug)]))

const factRows: FactRow[] = []
const sources: SourceRow[] = []
for (const doc of facts.docs as Record<string, unknown>[]) {
  const slug = ideaSlug.get(String(idOf(doc.idea)))
  if (!slug) continue
  const verified = text(doc.verifiedBy)
  const row: FactRow = {
    ideaSlug: slug,
    field: String(doc.field || ''),
    kind: text(doc.kind),
    supports: text(doc.supports),
    value: text(doc.value),
    unit: text(doc.unit),
    sourceUrl: String(doc.sourceUrl || ''),
    sourceType: String(doc.sourceType || ''),
    checkedOn: text(doc.checkedOn)?.slice(0, 10),
    verifiedBy: verified?.includes('@') ? undefined : verified,
    confirmNote: text(doc.confirmNote),
    sourceNote: text(doc.sourceNote),
    importKey: text(doc.importKey),
    status: String(doc.status || 'unconfirmed'),
  }
  factRows.push(row)
  if (/^https?:\/\//i.test(row.sourceUrl)) sources.push({ url: row.sourceUrl, sourceType: row.sourceType, ideaSlug: slug, factField: row.field })
}

const catalogue: Catalogue = {
  format: 1,
  exportedAt: new Date().toISOString().slice(0, 10),
  note: 'Sanitised export of published, non-EXAMPLE ideas and the public catalogue. No users, passwords, sessions or emails.',
  methodVersions: (methods.docs as Record<string, unknown>[]).map((doc) => ({
    version: String(doc.version),
    previousVersion: text(doc.previousVersion),
    scope: String(doc.scope || 'global'),
    status: String(doc.status),
    criteria: ((doc.criteria as Record<string, unknown>[]) || []).map((c) => ({
      key: String(c.key), label: String(c.label), measures: text(c.measures), evidence: text(c.evidence), weight: Number(c.weight),
    })),
    harmsHandling: text(doc.harmsHandling),
    approvedBy: text(doc.approvedBy)?.includes('@') ? undefined : text(doc.approvedBy),
    approvedAt: text(doc.approvedAt)?.slice(0, 10),
    changelog: text(doc.changelog),
  })),
  categories: (categories.docs as Record<string, unknown>[]).map((doc) => ({
    name: String(doc.name),
    slug: String(doc.slug),
    kind: String(doc.kind || 'scored'),
    description: text(doc.description),
    objectivity: text(doc.objectivity),
    order: doc.order == null ? undefined : Number(doc.order),
    status: String(doc.status || 'draft'),
    methodVersion: methodVersion.get(String(idOf(doc.activeMethodVersion))),
  })),
  ideas: (ideas.docs as Record<string, unknown>[]).map((doc) => ({
    title: String(doc.title),
    slug: String(doc.slug),
    isExample: false,
    type: String(doc.type),
    summary: text(doc.summary),
    aliases: ((doc.aliases as { name?: string }[]) || []).filter((a) => a?.name).map((a) => ({ name: String(a.name) })),
    originDate: text(doc.originDate),
    originDatePrecision: text(doc.originDatePrecision),
    originPlace: text(doc.originPlace),
    creditType: text(doc.creditType),
    credits: ((doc.credits as Record<string, unknown>[]) || []).filter((c) => c?.name).map((c) => ({
      name: String(c.name), role: text(c.role), contribution: text(c.contribution), sourceUrl: text(c.sourceUrl), sourceTitle: text(c.sourceTitle), checkedOn: text(c.checkedOn)?.slice(0, 10),
    })),
    wikidataQid: text(doc.wikidataQid),
    owidCharts: ((doc.owidCharts as Record<string, unknown>[]) || []).filter((c) => c?.url && c?.title).map((c) => ({ url: String(c.url), title: String(c.title), why: text(c.why) })),
    status: 'published',
    categorySlugs: ((doc.categories as unknown[]) || []).map((id) => categorySlug.get(String(idOf(id)))).filter((slug): slug is string => !!slug),
  })),
  facts: factRows,
  sources,
}

const problem = catalogueProblem(catalogue)
if (problem) {
  console.error(`deploy:export refused to write the file: ${problem}`)
  process.exit(1)
}
for (const line of catalogueSummary(catalogue)) console.log(line)
if (dryRun) {
  console.log('dry-run: file not written')
  process.exit(0)
}
fs.writeFileSync(outFile, `${JSON.stringify(catalogue, null, 2)}\n`)
console.log(`wrote ${path.relative(appDir, outFile)}`)
process.exit(0)
