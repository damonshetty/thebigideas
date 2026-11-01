import { getPayload } from 'payload'
import config from '@payload-config'
import crypto from 'node:crypto'
import fs from 'node:fs'
const p = await getPayload({ config })
const exists = async (collection: any, where: any) => (await p.find({ collection, where, limit: 1 })).docs[0] as any
// Local admin. Password generated and written to a 600 file; never printed.
const email = 'admin@thebigideas.local'
if (!(await exists('users', { email: { equals: email } }))) {
  const password = crypto.randomBytes(18).toString('base64url')
  fs.writeFileSync('.local-admin-credentials', `email=${email}\npassword=${password}\n`, { mode: 0o600 })
  await p.create({ collection: 'users', data: { email, password, roles: ['admin'], displayName: 'Local admin', _verified: true, ageBand: '18+' } as any })
}
const mv = (await exists('method-versions', { version: { equals: '0.1' } })) ?? await p.create({ collection: 'method-versions', data: {
  version: '0.1', scope: 'global', status: 'trial', harmsHandling: 'note',
  changelog: 'v0.1 criteria and weights accepted by Damon as a trial, to review. Harms shown as a sourced Downsides note, not scored.',
  criteria: [
    { key: 'reach', label: 'Reach', measures: 'How many people use or benefit', evidence: 'Official statistics bodies, company filings, UN/WHO/ITU data', weight: 25 },
    { key: 'depth', label: 'Depth of impact', measures: 'Size of benefit per person', evidence: 'Peer-reviewed studies, official health/economic data', weight: 25 },
    { key: 'longevity', label: 'Longevity', measures: 'How long it has delivered value and still does', evidence: 'Dated primary records', weight: 15 },
    { key: 'enabling', label: 'Enabling power', measures: 'What else it made possible', evidence: 'Patent offices, citation databases with a suitable licence', weight: 15 },
    { key: 'recognition', label: 'Recognition', measures: 'Major official honours', evidence: 'Prize bodies’ own laureate lists', weight: 10 },
    { key: 'originality', label: 'Originality', measures: 'First of its kind vs incremental', evidence: 'Earliest primary record (patent, paper, filing)', weight: 10 },
  ] } as any })
const cats: [string, string, string, string, boolean][] = [
  ['Inventions: everyday technology', 'everyday-technology', 'scored', 'Objects and tools that changed daily life.', false],
  ['Medicine and health', 'medicine-and-health', 'scored', 'Treatments, practices and discoveries that improved health.', true],
  ['Communication and computing', 'communication-and-computing', 'scored', 'Ways we share information and compute.', true],
  ['Energy and transport', 'energy-and-transport', 'scored', 'How we power things and move around.', true],
  ['Scientific breakthroughs', 'scientific-breakthroughs', 'scored', 'Theories and discoveries.', true],
  ['Concepts and ways of thinking', 'concepts', 'scored', 'Mental tools and frameworks.', false],
  ['Business ideas and models', 'business-ideas', 'scored', 'Ways of organising trade and work.', false],
  ['Social and political ideas', 'social-and-political-ideas', 'scored', 'Ideas about how societies run.', false],
  ['Food and agriculture', 'food-and-agriculture', 'scored', 'How we grow, keep and share food.', false],
  ['New Ideas', 'new-ideas', 'new-ideas', 'Member-submitted ideas, ranked by People’s votes only.', true],
]
const catIds: Record<string, any> = {}
for (const [i, [name, slug, kind, description, live]] of cats.entries()) {
  const c = (await exists('categories', { slug: { equals: slug } })) ?? await p.create({ collection: 'categories', data: {
    name, slug, kind, description, order: i, status: live ? 'live' : 'draft', activeMethodVersion: kind === 'scored' ? mv.id : undefined } as any })
  catIds[slug] = c.id
}
const ex = async (data: any) => (await exists('ideas', { slug: { equals: data.slug } })) ?? p.create({ collection: 'ideas', data: { ...data, isExample: true, status: 'published' } })
const a = await ex({ title: 'EXAMPLE: Scored idea (layout only)', slug: 'example-scored-idea', type: 'invention', categories: [catIds['medicine-and-health']],
  summary: 'EXAMPLE placeholder to show the page layout. Not a real idea; the numbers below are made up.' })
await ex({ title: 'EXAMPLE: Idea with missing data (layout only)', slug: 'example-missing-data', type: 'scientific', categories: [catIds['medicine-and-health']],
  summary: 'EXAMPLE placeholder showing how missing data widens the range. Not real.' })
await ex({ title: 'EXAMPLE: Member-submitted idea (layout only)', slug: 'example-new-idea', type: 'user_submitted', categories: [catIds['new-ideas']],
  summary: 'EXAMPLE placeholder for the New Ideas section. Not a real submission.' })
const b = await exists('ideas', { slug: { equals: 'example-missing-data' } })
const seedAdmin = await exists('users', { email: { equals: email } })
if (!(await exists('scores', { idea: { equals: a.id } }))) {
  await p.create({ collection: 'scores', data: { idea: a.id, methodVersion: mv.id, isExample: true, computedAt: new Date().toISOString(),
    subScores: [['reach', 70], ['depth', 60], ['longevity', 50], ['enabling', 40], ['recognition', 30], ['originality', 20]].map(([key, value]) => ({ key, value })) } as any })
  await p.create({ collection: 'scores', data: { idea: b.id, methodVersion: mv.id, isExample: true, computedAt: new Date().toISOString(),
    subScores: [{ key: 'reach', value: 50 }, { key: 'longevity', value: 50 }] } as any })
  await p.create({ collection: 'facts', data: { idea: a.id, field: 'EXAMPLE fact (not real)', supports: 'reach', value: '0', unit: 'example units',
    sourceUrl: 'https://example.org/', sourceType: 'official', checkedOn: new Date().toISOString(), status: 'confirmed', verifiedBy: 'seed (example)', confirmedBy: seedAdmin?.id, confirmNote: 'EXAMPLE seed fact, confirmed by the seed admin' } as any })
  await p.create({ collection: 'facts', data: { idea: a.id, kind: 'downside', field: 'EXAMPLE downside (not real)',
    sourceUrl: 'https://example.org/', sourceType: 'official', checkedOn: new Date().toISOString(), status: 'confirmed', verifiedBy: 'seed (example)', confirmedBy: seedAdmin?.id, confirmNote: 'EXAMPLE seed fact, confirmed by the seed admin' } as any })
}
// EXAMPLE-only layout data for shared credit, origin dates (timeline) and score history. Not real.
const exA: any = await p.findByID({ collection: 'ideas', id: a.id })
if (!exA.credits?.length) await p.update({ collection: 'ideas', id: a.id, data: { creditType: 'shared', originDate: '1900', originDatePrecision: 'approx', credits: [
  { name: 'EXAMPLE Person A (not real)', role: 'co-inventor', contribution: 'EXAMPLE: first working version (layout only).', sourceUrl: 'https://example.org/', sourceTitle: 'example.org (placeholder)', checkedOn: new Date().toISOString() },
  { name: 'EXAMPLE Team B (not real)', role: 'team', contribution: 'EXAMPLE: made it practical at scale (layout only).', sourceUrl: 'https://example.org/', sourceTitle: 'example.org (placeholder)', checkedOn: new Date().toISOString() },
  { name: 'EXAMPLE unsourced claim (never shown)', role: 'contributor' } ] } as any })
if (!b.originDate) await p.update({ collection: 'ideas', id: b.id, data: { originDate: '1950', originDatePrecision: 'decade' } as any })
const hist = await p.find({ collection: 'scores', where: { idea: { equals: a.id } }, limit: 5 })
if (hist.totalDocs < 2) await p.create({ collection: 'scores', data: { idea: a.id, methodVersion: mv.id, isExample: true, computedAt: new Date(Date.now() - 864e5 * 7).toISOString(),
  subScores: [['reach', 60], ['depth', 60], ['longevity', 50], ['enabling', 40], ['recognition', 30]].map(([key, value]) => ({ key, value })) } as any })
console.log('seed complete')
// EXAMPLE family-tree links and For/Against points (layout only; example.org sources are placeholders, not real evidence)
const c2 = await ex({ title: 'EXAMPLE: Follow-on idea (layout only)', slug: 'example-follow-on', type: 'invention', categories: [catIds['medicine-and-health']],
  summary: 'EXAMPLE record used to show the "Built on" family tree. Not a real idea.' })
const link = async (data: any) => (await exists('idea-links', { and: [{ from: { equals: data.from } }, { to: { equals: data.to } }, { status: { equals: data.status } }] }))
  ?? p.create({ collection: 'idea-links', data: { ...data, isExample: true } })
await link({ from: c2.id, to: a.id, relation: 'built_on', status: 'confirmed', note: 'EXAMPLE link for layout', sourceUrl: 'https://example.org/example-source',
  sourceTitle: 'EXAMPLE source (placeholder)', checkedOn: '2026-11-01' })
await link({ from: c2.id, to: b.id, relation: 'inspired_by', status: 'lead', note: 'EXAMPLE unsourced lead: must never be shown publicly' })
const arg = async (data: any) => (await exists('arguments', { text: { equals: data.text } })) ?? p.create({ collection: 'arguments', data: { ...data, idea: a.id, isExample: true } })
await arg({ side: 'for', kind: 'sourced', status: 'published', text: 'EXAMPLE sourced point (layout only).', sourceUrl: 'https://example.org/example-source',
  sourceTitle: 'EXAMPLE source (placeholder)', checkedOn: '2026-11-01' })
await arg({ side: 'against', kind: 'opinion', status: 'published', text: 'EXAMPLE opinion point, approved by a moderator (layout only).', authorName: 'EXAMPLE member' })
await arg({ side: 'against', kind: 'opinion', status: 'pending', text: 'EXAMPLE opinion point awaiting moderation: must not be shown.', authorName: 'EXAMPLE member' })
process.exit(0)
