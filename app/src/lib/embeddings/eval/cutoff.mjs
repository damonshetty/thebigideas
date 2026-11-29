/**
 * Site-search gate. Builds the demo catalogue (research ideas plus candidate ideas),
 * then runs the same search the website uses.
 * Fails if precision@5, recall@10 or MRR fall below the committed line,
 * or if any hard negative comes back with an idea, or if a draft idea appears.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { corpusRecords, currentSummary } from '../../askSources/passages.mjs'
import { searchIdeas } from '../../search.ts'
import { parseCsv, slugify } from '../../researchImport.ts'
import { EMBEDDING_MODEL, SITE_VECTOR_MAX_DISTANCE } from '../constants.mjs'
import { categoryLabel, loadAliasMap } from '../documents.mjs'
import { embedLocal } from '../model.mjs'
import { reindex } from '../reindex.mjs'
import { vectorLiteral } from '../rank.mjs'
import { negatives, outsideCutoff, positives } from './labels.mjs'
import { falseMatchRate, mean, precisionAt, recallAt, reciprocalRank } from './metrics.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const BASELINE_PATH = path.join(HERE, 'cutoff-baseline.json')
const CANDIDATES = path.resolve(HERE, '../../../../../research/candidates.csv')
const DRAFT_SLUG = 'draft-should-not-appear'
const DRAFT_TITLE = 'Draft only quartz harmonica'

function round(n) {
  return Math.round(n * 1e6) / 1e6
}

function catalogueRows() {
  const records = corpusRecords()
  const bySlug = new Map()
  for (const record of records) {
    bySlug.set(record.slug, {
      slug: record.slug,
      title: record.title,
      summary: currentSummary(record),
      category: categoryLabel(record.category_slug),
      type: record.type || 'invention',
    })
  }
  const candidates = parseCsv(fs.readFileSync(CANDIDATES, 'utf8'))
  for (const row of candidates) {
    const slug = slugify(row.idea)
    if (bySlug.has(slug)) continue
    bySlug.set(slug, {
      slug,
      title: row.idea,
      summary: '',
      category: categoryLabel(row.category_slug),
      type: 'invention',
    })
  }
  return [...bySlug.values()].sort((a, b) => a.slug.localeCompare(b.slug))
}

async function ensureScratch(pool, slugs) {
  await pool.query('CREATE EXTENSION IF NOT EXISTS vector')
  await pool.query('CREATE EXTENSION IF NOT EXISTS unaccent')
  await pool.query('CREATE EXTENSION IF NOT EXISTS pg_trgm')
  const reg = await pool.query(`SELECT to_regclass('public.ideas') AS name`)
  if (reg.rows[0]?.name) {
    const cols = await pool.query(
      `SELECT column_name FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'ideas'`,
    )
    const names = new Set(cols.rows.map((row) => row.column_name))
    if (names.has('origin_date') || names.has('credit_type')) {
      console.error('refusing: ideas table looks like the application database, not an empty eval database')
      process.exit(1)
    }
    const existing = await pool.query('SELECT slug FROM ideas')
    const foreign = existing.rows
      .map((row) => row.slug)
      .filter((slug) => !slugs.has(slug) && !String(slug).startsWith('example-search-') && !String(slug).startsWith('draft-'))
    if (foreign.length) {
      console.error(`refusing: ideas table has rows this eval did not create (${foreign.slice(0, 5).join(', ')})`)
      process.exit(1)
    }
    await pool.query(`ALTER TABLE ideas ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now()`)
    await pool.query(`ALTER TABLE ideas ADD COLUMN IF NOT EXISTS created_at timestamptz DEFAULT now()`)
  } else {
    await pool.query(`
      CREATE TABLE ideas (
        id serial PRIMARY KEY,
        title text,
        slug text UNIQUE,
        summary text,
        is_example boolean DEFAULT false,
        status text,
        type text,
        updated_at timestamptz DEFAULT now(),
        created_at timestamptz DEFAULT now()
      )`)
  }
  await pool.query(`
    CREATE TABLE IF NOT EXISTS ideas_aliases (
      id text PRIMARY KEY,
      _order integer,
      _parent_id integer,
      name text
    )`)
  await pool.query(`
    CREATE TABLE IF NOT EXISTS categories (
      id serial PRIMARY KEY,
      name text UNIQUE
    )`)
  await pool.query(`
    CREATE TABLE IF NOT EXISTS ideas_rels (
      parent_id integer,
      path text,
      categories_id integer
    )`)
}

async function loadCatalogue(pool) {
  const ideas = catalogueRows()
  const slugs = new Set(ideas.map((idea) => idea.slug))
  slugs.add(DRAFT_SLUG)
  await ensureScratch(pool, slugs)
  await pool.query('TRUNCATE ideas_aliases, ideas_rels, ideas RESTART IDENTITY CASCADE')
  await pool.query('DELETE FROM categories')
  const aliasMap = loadAliasMap()
  const categoryIds = new Map()
  for (const idea of ideas) {
    if (!categoryIds.has(idea.category)) {
      const inserted = await pool.query(
        `INSERT INTO categories (name) VALUES ($1) ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name RETURNING id`,
        [idea.category],
      )
      categoryIds.set(idea.category, inserted.rows[0].id)
    }
    const row = await pool.query(
      `INSERT INTO ideas (title, slug, summary, is_example, status, type)
       VALUES ($1, $2, $3, false, 'published', $4) RETURNING id`,
      [idea.title, idea.slug, idea.summary, idea.type],
    )
    const id = row.rows[0].id
    await pool.query(
      `INSERT INTO ideas_rels (parent_id, path, categories_id) VALUES ($1, 'categories', $2)`,
      [id, categoryIds.get(idea.category)],
    )
    const names = aliasMap.get(idea.slug) || []
    let order = 1
    for (const name of names) {
      await pool.query(
        `INSERT INTO ideas_aliases (id, _order, _parent_id, name) VALUES ($1, $2, $3, $4)`,
        [`${idea.slug}-${order}`, order, id, name],
      )
      order++
    }
  }
  await pool.query(
    `INSERT INTO ideas (title, slug, summary, is_example, status, type)
     VALUES ($1, $2, '', false, 'draft', 'invention')`,
    [DRAFT_TITLE, DRAFT_SLUG],
  )
  return ideas.length
}

async function nearest(pool, vector, relevant) {
  const literal = vectorLiteral(vector)
  const top = await pool.query(
    `SELECT e.slug, (e.embedding <=> $1::vector)::float AS distance
     FROM search_embeddings e
     JOIN ideas i ON i.slug = e.slug
     WHERE e.kind = 'idea' AND e.model = $2 AND i.status = 'published'
     ORDER BY e.embedding <=> $1::vector, e.slug
     LIMIT 1`,
    [literal, EMBEDDING_MODEL],
  )
  let relevantDistance = null
  if (relevant?.length) {
    const hit = await pool.query(
      `SELECT MIN(e.embedding <=> $1::vector)::float AS distance
       FROM search_embeddings e
       WHERE e.kind = 'idea' AND e.model = $2 AND e.slug = ANY($3::text[])`,
      [literal, EMBEDDING_MODEL, relevant],
    )
    relevantDistance = hit.rows[0]?.distance ?? null
  }
  return {
    nearestSlug: top.rows[0]?.slug ?? null,
    nearestDistance: top.rows[0]?.distance ?? null,
    relevantDistance,
  }
}

function buckets(rows, key) {
  const bins = [
    ['under 0.40', (d) => d < 0.4],
    ['0.40 to 0.55', (d) => d >= 0.4 && d <= 0.55],
    ['0.55 to 0.80', (d) => d > 0.55 && d <= 0.8],
    ['over 0.80', (d) => d > 0.8],
  ]
  const counts = {}
  for (const [label] of bins) counts[label] = 0
  for (const row of rows) {
    const distance = row[key]
    if (distance == null) continue
    const bin = bins.find(([, test]) => test(distance))
    if (bin) counts[bin[0]]++
  }
  return counts
}

export async function runCutoffEval(pool) {
  const loaded = await loadCatalogue(pool)
  await reindex(pool, { embed: embedLocal, includePassages: false })
  const queries = [...positives, ...negatives, ...outsideCutoff]
  const vectors = await embedLocal(queries.map((item) => item.query))
  const distanceById = new Map()
  for (let i = 0; i < queries.length; i++) {
    distanceById.set(queries[i].id, await nearest(pool, vectors[i], queries[i].relevant))
  }

  const positiveRows = []
  for (const item of positives) {
    const hits = await searchIdeas(pool, item.query, 10, false)
    const ranked = hits.map((hit) => hit.slug)
    positiveRows.push({
      id: item.id,
      kind: item.kind,
      query: item.query,
      relevant: item.relevant,
      ranked,
      precisionAt5: precisionAt(ranked, item.relevant, 5),
      recallAt10: recallAt(ranked, item.relevant, 10),
      mrr: reciprocalRank(ranked, item.relevant),
      ...distanceById.get(item.id),
    })
  }
  const negativeRows = []
  for (const item of negatives) {
    const hits = await searchIdeas(pool, item.query, 10, false)
    negativeRows.push({
      id: item.id,
      kind: item.kind,
      query: item.query,
      returned: hits.map((hit) => hit.slug),
      ...distanceById.get(item.id),
    })
  }
  const outsideRows = outsideCutoff.map((item) => ({
    id: item.id,
    query: item.query,
    relevant: item.relevant,
    ...distanceById.get(item.id),
  }))
  const draftHits = await searchIdeas(pool, DRAFT_TITLE, 10, false)
  const draftShown = draftHits.some((hit) => hit.slug === DRAFT_SLUG)

  const scores = {
    precisionAt5: mean(positiveRows.map((row) => row.precisionAt5)),
    recallAt10: mean(positiveRows.map((row) => row.recallAt10)),
    mrr: mean(positiveRows.map((row) => row.mrr)),
    falseMatchRate: falseMatchRate(negativeRows.map((row) => row.returned.length)),
  }
  const baseline = JSON.parse(fs.readFileSync(BASELINE_PATH, 'utf8'))
  const failures = []
  if (baseline.model !== EMBEDDING_MODEL) failures.push(`cutoff baseline model ${baseline.model} is not ${EMBEDDING_MODEL}`)
  if (Math.abs(baseline.cutoff - SITE_VECTOR_MAX_DISTANCE) > 1e-9) {
    failures.push(`cutoff baseline ${baseline.cutoff} is not the site cutoff ${SITE_VECTOR_MAX_DISTANCE}`)
  }
  if (round(scores.precisionAt5) + 1e-9 < round(baseline.precisionAt5)) {
    failures.push(`precision@5 ${round(scores.precisionAt5)} is below ${round(baseline.precisionAt5)}`)
  }
  if (round(scores.recallAt10) + 1e-9 < round(baseline.recallAt10)) {
    failures.push(`recall@10 ${round(scores.recallAt10)} is below ${round(baseline.recallAt10)}`)
  }
  if (round(scores.mrr) + 1e-9 < round(baseline.mrr)) {
    failures.push(`MRR ${round(scores.mrr)} is below ${round(baseline.mrr)}`)
  }
  if (round(scores.falseMatchRate) > round(baseline.falseMatchRate) + 1e-9) {
    failures.push(`false-match rate ${round(scores.falseMatchRate)} is above ${round(baseline.falseMatchRate)}`)
  }
  for (const row of negativeRows) {
    if (row.returned.length) failures.push(`hard negative ${row.id} returned ${row.returned.join(', ')}`)
  }
  if (draftShown) failures.push('a draft idea appeared in search')
  const positiveDistances = positiveRows.map((row) => row.relevantDistance).filter((n) => n != null).sort((a, b) => a - b)
  const negativeDistances = negativeRows.map((row) => row.nearestDistance).filter((n) => n != null).sort((a, b) => a - b)
  return {
    ok: failures.length === 0,
    loaded,
    cutoff: SITE_VECTOR_MAX_DISTANCE,
    scores,
    baseline,
    failures,
    positiveRows,
    negativeRows,
    outsideRows,
    draftShown,
    distribution: {
      positives: buckets(positiveRows, 'relevantDistance'),
      negatives: buckets(negativeRows, 'nearestDistance'),
      positiveMin: positiveDistances[0] ?? null,
      positiveMax: positiveDistances[positiveDistances.length - 1] ?? null,
      negativeMin: negativeDistances[0] ?? null,
      negativeMax: negativeDistances[negativeDistances.length - 1] ?? null,
    },
  }
}

export function printCutoff(report) {
  const s = report.scores
  process.stdout.write(`\nSite search, cosine cutoff ${report.cutoff} (${report.loaded} published ideas)\n`)
  process.stdout.write(`precision@5 ${round(s.precisionAt5).toFixed(6)}   recall@10 ${round(s.recallAt10).toFixed(6)}   MRR ${round(s.mrr).toFixed(6)}   false-match ${round(s.falseMatchRate).toFixed(6)}\n`)
  for (const row of report.positiveRows) {
    const mark = row.recallAt10 === 1 ? 'ok' : 'MISS'
    const distance = row.relevantDistance == null ? '-' : row.relevantDistance.toFixed(3)
    process.stdout.write(`${mark.padEnd(4)} ${row.id.padEnd(20)} d ${distance}  ${row.ranked.slice(0, 3).join(', ')}\n`)
  }
  for (const row of report.negativeRows) {
    const mark = row.returned.length ? 'BAD' : 'ok'
    const distance = row.nearestDistance == null ? '-' : row.nearestDistance.toFixed(3)
    process.stdout.write(`${mark.padEnd(4)} ${row.id.padEnd(20)} nearest ${distance} ${row.nearestSlug || ''} ${row.returned.slice(0, 3).join(', ')}\n`)
  }
  process.stdout.write('Past the cutoff (not required):\n')
  for (const row of report.outsideRows) {
    const distance = row.relevantDistance == null ? '-' : row.relevantDistance.toFixed(3)
    process.stdout.write(`    ${row.id.padEnd(16)} relevant ${distance}  nearest ${row.nearestSlug} ${row.nearestDistance == null ? '' : row.nearestDistance.toFixed(3)}\n`)
  }
  process.stdout.write(`distances ${JSON.stringify(report.distribution)}\n`)
}
