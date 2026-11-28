import { getPayload } from 'payload'
import config from '@payload-config'
import type { Catalogue, CategoryRow, FactRow, IdeaRow, MethodRow } from '../src/lib/deploy/catalogue'

type Doc = { id: number | string }

async function upsert(payload: Awaited<ReturnType<typeof getPayload>>, collection: string, where: Record<string, unknown>, data: Record<string, unknown>): Promise<Doc> {
  const found = await payload.find({ collection: collection as 'ideas', where: where as never, limit: 1, depth: 0, overrideAccess: true })
  const current = found.docs[0] as Doc | undefined
  if (current) {
    return payload.update({ collection: collection as 'ideas', id: current.id, data: data as never, overrideAccess: true }) as Promise<Doc>
  }
  return payload.create({ collection: collection as 'ideas', data: data as never, overrideAccess: true }) as Promise<Doc>
}

function methodData(row: MethodRow) {
  return {
    version: row.version,
    previousVersion: row.previousVersion,
    scope: row.scope,
    status: row.status,
    criteria: row.criteria.map(({ key, label, measures, evidence, weight }) => ({ key, label, measures, evidence, weight })),
    harmsHandling: row.harmsHandling,
    approvedBy: row.approvedBy,
    approvedAt: row.approvedAt,
    changelog: row.changelog,
  }
}

function categoryData(row: CategoryRow, methodId?: number | string) {
  return {
    name: row.name,
    slug: row.slug,
    kind: row.kind,
    description: row.description,
    objectivity: row.objectivity,
    order: row.order,
    status: row.status,
    activeMethodVersion: methodId,
  }
}

function ideaData(row: IdeaRow, categoryIds: (number | string)[]) {
  return {
    title: row.title,
    slug: row.slug,
    isExample: !!row.isExample,
    type: row.type,
    summary: row.summary,
    aliases: (row.aliases || []).filter((a) => a.name).map(({ name }) => ({ name })),
    originDate: row.originDate,
    originDatePrecision: row.originDatePrecision,
    originPlace: row.originPlace,
    creditType: row.creditType,
    credits: (row.credits || []).map(({ name, role, contribution, sourceUrl, sourceTitle, checkedOn }) => ({ name, role, contribution, sourceUrl, sourceTitle, checkedOn })),
    wikidataQid: row.wikidataQid,
    owidCharts: (row.owidCharts || []).map(({ url, title, why }) => ({ url, title, why })),
    status: row.status,
    categories: categoryIds,
  }
}

function factData(row: FactRow, ideaId: number | string) {
  return {
    idea: ideaId,
    field: row.field,
    kind: row.kind || 'impact',
    supports: row.kind === 'downside' ? undefined : row.supports,
    value: row.value,
    unit: row.unit,
    sourceUrl: row.sourceUrl,
    sourceType: row.sourceType,
    checkedOn: row.checkedOn,
    verifiedBy: row.verifiedBy,
    confirmNote: row.confirmNote,
    sourceNote: row.sourceNote,
    importKey: row.importKey,
    status: row.status,
  }
}

/** Insert or update the catalogue. Users are never created. */
export async function applyCatalogue(catalogue: Catalogue) {
  const payload = await getPayload({ config })
  const methodIds = new Map<string, number | string>()
  for (const row of catalogue.methodVersions) {
    const doc = await upsert(payload, 'method-versions', { version: { equals: row.version } }, methodData(row))
    methodIds.set(row.version, doc.id)
  }
  const categoryIds = new Map<string, number | string>()
  for (const row of catalogue.categories) {
    const doc = await upsert(payload, 'categories', { slug: { equals: row.slug } }, categoryData(row, row.methodVersion ? methodIds.get(row.methodVersion) : undefined))
    categoryIds.set(row.slug, doc.id)
  }
  const ideaIds = new Map<string, number | string>()
  for (const row of catalogue.ideas) {
    const ids = row.categorySlugs.map((slug) => categoryIds.get(slug)).filter((id): id is number | string => id != null)
    if (!ids.length) throw new Error(`idea ${row.slug} has no category in this catalogue`)
    const doc = await upsert(payload, 'ideas', { slug: { equals: row.slug } }, ideaData(row, ids))
    ideaIds.set(row.slug, doc.id)
  }
  for (const row of catalogue.facts) {
    const ideaId = ideaIds.get(row.ideaSlug)
    if (ideaId == null) throw new Error(`fact "${row.field}" has no idea ${row.ideaSlug}`)
    const where = row.importKey
      ? { importKey: { equals: row.importKey } }
      : { and: [{ idea: { equals: ideaId } }, { field: { equals: row.field } }, { sourceUrl: { equals: row.sourceUrl } }] }
    await upsert(payload, 'facts', where, factData(row, ideaId))
  }
  return {
    methods: catalogue.methodVersions.length,
    categories: catalogue.categories.length,
    ideas: catalogue.ideas.length,
    facts: catalogue.facts.length,
  }
}
