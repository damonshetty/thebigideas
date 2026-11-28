import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { currentSummary, passagesFromRecord } from '../askSources/passages.mjs'
import { EMBEDDING_MODEL } from './constants.mjs'
import { contentHash } from './hash.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url))

/** Names from the seed catalogue. A slug we do not know is shown with the hyphens turned into spaces. */
const CATEGORY_NAMES = {
  'everyday-technology': 'Inventions: everyday technology',
  'medicine-and-health': 'Medicine and health',
  'communication-and-computing': 'Communication and computing',
  'energy-and-transport': 'Energy and transport',
  'scientific-breakthroughs': 'Scientific breakthroughs',
  concepts: 'Concepts and ways of thinking',
  'business-ideas': 'Business ideas and models',
  'social-and-political-ideas': 'Social and political ideas',
  'food-and-agriculture': 'Food and agriculture',
  'new-ideas': 'New Ideas',
}

const EMBED_CHARS = 8000

export function categoryLabel(slug) {
  if (!slug) return ''
  return CATEGORY_NAMES[slug] || String(slug).replace(/-/g, ' ')
}

export function defaultAliasFile() {
  return path.resolve(HERE, '../../../content/aliases.json')
}

export function loadAliasMap(file = defaultAliasFile()) {
  const map = new Map()
  if (!file || !fs.existsSync(file)) return map
  const raw = JSON.parse(fs.readFileSync(file, 'utf8'))
  for (const [slug, names] of Object.entries(raw)) {
    if (slug.startsWith('_') || !Array.isArray(names)) continue
    map.set(slug, unique(names))
  }
  return map
}

function unique(list) {
  const out = []
  const seen = new Set()
  for (const item of list || []) {
    const text = String(item ?? '').trim()
    const key = text.toLowerCase()
    if (!text || seen.has(key)) continue
    seen.add(key)
    out.push(text)
  }
  return out
}

export function clip(text) {
  const s = String(text ?? '').trim()
  return s.length <= EMBED_CHARS ? s : s.slice(0, EMBED_CHARS)
}

/** Words the vector is built from: title, summary, categories. Aliases stay on the keyword side. */
export function ideaEmbeddingText({ title, summary, categories }) {
  const lines = [String(title ?? '').trim()]
  const summaryText = String(summary ?? '').trim()
  if (summaryText) lines.push(summaryText)
  const cats = unique(categories)
  if (cats.length) lines.push(`Categories: ${cats.join(', ')}`)
  return lines.filter(Boolean).join('\n\n')
}

/** Full-text document. Aliases are included so "aeroplane" and "TCP/IP" still match as keywords. */
export function ideaKeywordFields({ title, summary, categories, aliases }) {
  const also = unique(aliases)
  const body = [
    String(summary ?? '').trim(),
    unique(categories).join(', '),
    also.length ? `Also known as: ${also.join(', ')}` : '',
  ].filter(Boolean).join('\n')
  return { title: String(title ?? '').trim(), body }
}

export function passageEmbeddingText(p) {
  return [p.title, p.quote, p.whatItSupports].map((part) => String(part ?? '').trim()).filter(Boolean).join('\n\n')
}

export function passageKeywordFields(p) {
  return {
    title: String(p.title ?? '').trim(),
    body: [p.quote, p.whatItSupports].map((part) => String(part ?? '').trim()).filter(Boolean).join('\n'),
  }
}

/** Plain words for Postgres full-text. Slashes and punctuation become spaces so "TCP/IP" is two words. */
export function ftsQuery(raw) {
  return String(raw ?? '')
    .normalize('NFKC')
    .replace(/[^0-9A-Za-z]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80)
}

function makeDoc({ kind, docId, slug, ideaId, title, body, embedText, model }) {
  const storedEmbed = clip(embedText)
  return {
    kind,
    docId,
    slug,
    ideaId: ideaId ?? null,
    title,
    body,
    embedText: storedEmbed,
    hash: contentHash({ model, kind, title, body, embedText: storedEmbed }),
  }
}

/**
 * One document per idea. A database row wins for title and summary when it has them,
 * because that is what the site shows. Research text fills anything the database leaves blank.
 */
export function buildIdeaDocs({ records, aliasMap, dbIdeas, model = EMBEDDING_MODEL }) {
  const bySlug = new Map()
  for (const record of records || []) {
    if (!record?.slug || !record.title) continue
    const categories = [categoryLabel(record.category_slug)].filter(Boolean)
    const aliases = aliasMap?.get(record.slug) || []
    const summary = currentSummary(record)
    const fields = ideaKeywordFields({ title: record.title, summary, categories, aliases })
    bySlug.set(record.slug, {
      source: { title: record.title, summary, categories, aliases },
      doc: makeDoc({
        kind: 'idea',
        docId: record.slug,
        slug: record.slug,
        ideaId: null,
        title: fields.title,
        body: fields.body,
        embedText: ideaEmbeddingText({ title: record.title, summary, categories }),
        model,
      }),
    })
  }
  for (const row of dbIdeas || []) {
    if (!row?.slug) continue
    const prev = bySlug.get(row.slug)
    const categories = unique(row.categories).length ? unique(row.categories) : (prev?.source.categories || [])
    const aliases = unique([...(prev?.source.aliases || []), ...(row.aliases || []), ...(aliasMap?.get(row.slug) || [])])
    const summary = String(row.summary || '').trim() || prev?.source.summary || ''
    const title = String(row.title || '').trim() || prev?.source.title || row.slug
    const fields = ideaKeywordFields({ title, summary, categories, aliases })
    bySlug.set(row.slug, {
      source: { title, summary, categories, aliases },
      doc: makeDoc({
        kind: 'idea',
        docId: row.slug,
        slug: row.slug,
        ideaId: row.id ?? null,
        title: fields.title,
        body: fields.body,
        embedText: ideaEmbeddingText({ title, summary, categories }),
        model,
      }),
    })
  }
  return [...bySlug.values()].map((entry) => entry.doc).sort((a, b) => a.docId.localeCompare(b.docId))
}

/** One document per citable passage. Instruction-shaped sources are left out, so they cannot be retrieved. */
export function buildPassageDocs(records, model = EMBEDDING_MODEL) {
  const docs = []
  for (const record of records || []) {
    for (const passage of passagesFromRecord(record)) {
      if (passage.untrusted) continue
      const embedText = passageEmbeddingText(passage)
      if (!embedText) continue
      const fields = passageKeywordFields(passage)
      docs.push(makeDoc({
        kind: 'passage',
        docId: passage.id,
        slug: passage.slug,
        ideaId: null,
        title: fields.title,
        body: fields.body,
        embedText,
        model,
      }))
    }
  }
  return docs.sort((a, b) => a.docId.localeCompare(b.docId))
}
