/**
 * Sanitised catalogue used to fill a new Supabase database.
 * Ideas, facts and sources are whatever is currently published.
 * No users, passwords, sessions, emails or backups.
 */
import fs from 'node:fs'

export const CATALOGUE_FORMAT = 1

export type MethodRow = {
  version: string
  previousVersion?: string
  scope: string
  status: string
  criteria: { key: string; label: string; measures?: string; evidence?: string; weight: number }[]
  harmsHandling?: string
  approvedBy?: string
  approvedAt?: string
  changelog?: string
  categorySlug?: string
}

export type CategoryRow = {
  name: string
  slug: string
  kind: string
  description?: string
  objectivity?: string
  order?: number
  status: string
  methodVersion?: string
}

export type IdeaRow = {
  title: string
  slug: string
  isExample?: boolean
  type: string
  summary?: string
  aliases?: { name: string }[]
  originDate?: string
  originDatePrecision?: string
  originPlace?: string
  creditType?: string
  credits?: { name: string; role?: string; contribution?: string; sourceUrl?: string; sourceTitle?: string; checkedOn?: string }[]
  wikidataQid?: string
  owidCharts?: { url: string; title: string; why?: string }[]
  status: string
  categorySlugs: string[]
}

export type FactRow = {
  ideaSlug: string
  field: string
  kind?: string
  supports?: string
  value?: string
  unit?: string
  sourceUrl: string
  sourceType: string
  checkedOn?: string
  verifiedBy?: string
  confirmNote?: string
  sourceNote?: string
  importKey?: string
  status: string
}

export type SourceRow = {
  url: string
  sourceType?: string
  title?: string
  ideaSlug?: string
  factField?: string
}

export type Catalogue = {
  format: number
  exportedAt: string
  note: string
  methodVersions: MethodRow[]
  categories: CategoryRow[]
  ideas: IdeaRow[]
  facts: FactRow[]
  sources: SourceRow[]
}

const DROP_KEYS = new Set([
  'password', 'hash', 'salt', 'secret', 'token', 'email', 'session', 'sessions',
  'resetpasswordtoken', 'resetpasswordexpiration', 'loginattempts', 'apikey',
  'accesskey', 'secretaccesskey', 'confirmedby', 'submission', 'users',
])

const SECRET_VALUE = /postgres(?:ql)?:\/\/\S+@|BEGIN (?:RSA |OPENSSH )?PRIVATE KEY|eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}|sk-[A-Za-z0-9]{8,}|service_role/

export function loadCatalogue(file: string): Catalogue {
  const raw = JSON.parse(fs.readFileSync(file, 'utf8')) as Catalogue
  const problem = catalogueProblem(raw)
  if (problem) throw new Error(`${file}: ${problem}`)
  return raw
}

export function catalogueProblem(data: Catalogue): string {
  if (!data || data.format !== CATALOGUE_FORMAT) return `format must be ${CATALOGUE_FORMAT}`
  if (!Array.isArray(data.methodVersions) || !Array.isArray(data.categories) || !Array.isArray(data.ideas) || !Array.isArray(data.facts) || !Array.isArray(data.sources)) {
    return 'methodVersions, categories, ideas, facts and sources must be arrays'
  }
  const leaked = secretHit(data)
  if (leaked) return `refusing a value that looks like a secret (${leaked})`
  const dropped = droppedKey(data)
  if (dropped) return `refusing a field that must not be deployed (${dropped})`
  for (const idea of data.ideas) {
    if (idea.status !== 'published') return `idea ${idea.slug || '(no slug)'} is not published`
    if (!idea.slug || !idea.title) return 'every idea needs a title and a slug'
  }
  const slugs = new Set(data.ideas.map((i) => i.slug))
  for (const fact of data.facts) {
    if (!slugs.has(fact.ideaSlug)) return `fact "${fact.field}" points at an idea that is not in this file (${fact.ideaSlug})`
    if (!/^https?:\/\//i.test(fact.sourceUrl || '')) return `fact "${fact.field}" has no http(s) source`
  }
  return ''
}

export function catalogueSummary(data: Catalogue): string[] {
  const live = data.categories.filter((c) => c.status === 'live').length
  return [
    `method versions: ${data.methodVersions.length}`,
    `categories: ${data.categories.length} (${live} live)`,
    `published ideas: ${data.ideas.length}`,
    `facts: ${data.facts.length}`,
    `sources: ${data.sources.length}`,
  ]
}

function droppedKey(value: unknown, path = ''): string {
  if (!value || typeof value !== 'object') return ''
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i++) {
      const hit = droppedKey(value[i], `${path}[${i}]`)
      if (hit) return hit
    }
    return ''
  }
  for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
    if (DROP_KEYS.has(key.toLowerCase())) return path ? `${path}.${key}` : key
    const hit = droppedKey(child, path ? `${path}.${key}` : key)
    if (hit) return hit
  }
  return ''
}

function secretHit(value: unknown): string {
  if (typeof value === 'string') return SECRET_VALUE.test(value) ? 'secret-shaped string' : ''
  if (!value || typeof value !== 'object') return ''
  if (Array.isArray(value)) {
    for (const item of value) {
      const hit = secretHit(item)
      if (hit) return hit
    }
    return ''
  }
  for (const child of Object.values(value as Record<string, unknown>)) {
    const hit = secretHit(child)
    if (hit) return hit
  }
  return ''
}

/** Drop user and secret fields from a database row before it is written to the export. */
export function stripSecrets<T>(value: T): T {
  return walk(value) as T
}

function walk(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(walk)
  if (!value || typeof value !== 'object') {
    if (typeof value === 'string' && SECRET_VALUE.test(value)) throw new Error('refusing to export a secret-shaped value')
    return value
  }
  const out: Record<string, unknown> = {}
  for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
    if (DROP_KEYS.has(key.toLowerCase())) continue
    if (key.toLowerCase() === 'verifiedby' && typeof child === 'string' && child.includes('@')) continue
    if (key.toLowerCase() === 'approvedby' && typeof child === 'string' && child.includes('@')) continue
    out[key] = walk(child)
  }
  return out
}
