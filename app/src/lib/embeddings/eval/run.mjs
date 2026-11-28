/**
 * Retrieval gate. Keyword (Postgres full-text) vs vector vs hybrid (reciprocal rank fusion).
 * Fails if hybrid recall@5 or MRR drops below the committed baseline.
 * Local database only. The local embedding model is downloaded once into the cache. No API key is read.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import pg from 'pg'
import { EMBEDDING_DIMS, EMBEDDING_MODEL } from '../constants.mjs'
import { embedLocal } from '../model.mjs'
import { reindex } from '../reindex.mjs'
import { keywordIds, vectorIds } from '../rank.mjs'
import { rrf } from '../rrf.mjs'
import { cases } from './cases.mjs'
import { printCutoff, runCutoffEval } from './cutoff.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const BASELINE_PATH = path.join(HERE, 'baseline.json')
const LIST = 100

function assertLocal(connectionString) {
  let parsed
  try {
    parsed = new URL(connectionString || '')
  } catch {
    console.error('refusing: DATABASE_URL is missing or not a URL')
    process.exit(1)
  }
  if (parsed.hostname !== '127.0.0.1' && parsed.hostname !== 'localhost') {
    console.error('refusing: retrieval eval only runs against a local database')
    process.exit(1)
  }
}

function recallAt(ranked, expected, k) {
  const top = new Set(ranked.slice(0, k))
  const hit = expected.filter((slug) => top.has(slug)).length
  return expected.length ? hit / expected.length : 0
}

function reciprocalRank(ranked, expected) {
  const want = new Set(expected)
  const index = ranked.findIndex((slug) => want.has(slug))
  return index < 0 ? 0 : 1 / (index + 1)
}

function mean(nums) {
  return nums.reduce((sum, n) => sum + n, 0) / nums.length
}

function summarise(rows, key) {
  return {
    recallAt5: mean(rows.map((row) => recallAt(row[key], row.expected, 5))),
    mrr: mean(rows.map((row) => reciprocalRank(row[key], row.expected))),
  }
}

function round(n) {
  return Math.round(n * 1e6) / 1e6
}

export async function runEval(pool) {
  await reindex(pool, { embed: embedLocal, includePassages: false, useDbIdeas: false })
  const vectors = await embedLocal(cases.map((item) => item.query))
  const rows = []
  for (let i = 0; i < cases.length; i++) {
    const item = cases[i]
    const keyword = await keywordIds(pool, item.query, { limit: LIST })
    const vector = await vectorIds(pool, vectors[i], { limit: LIST })
    const hybrid = rrf([keyword, vector]).map((hit) => hit.id)
    rows.push({ id: item.id, query: item.query, expected: item.expected, keyword, vector, hybrid })
  }
  const scores = {
    keyword: summarise(rows, 'keyword'),
    vector: summarise(rows, 'vector'),
    hybrid: summarise(rows, 'hybrid'),
  }
  const baseline = JSON.parse(fs.readFileSync(BASELINE_PATH, 'utf8'))
  const failures = []
  if (baseline.model !== EMBEDDING_MODEL) failures.push(`baseline model ${baseline.model} is not ${EMBEDDING_MODEL}`)
  if (baseline.dims !== EMBEDDING_DIMS) failures.push(`baseline dims ${baseline.dims} is not ${EMBEDDING_DIMS}`)
  if (scores.hybrid.recallAt5 + 1e-9 < baseline.hybridRecallAt5) {
    failures.push(`hybrid recall@5 ${scores.hybrid.recallAt5} is below ${baseline.hybridRecallAt5}`)
  }
  if (scores.hybrid.mrr + 1e-9 < baseline.hybridMrr) {
    failures.push(`hybrid MRR ${scores.hybrid.mrr} is below ${baseline.hybridMrr}`)
  }
  const queries = rows.map((row) => ({
    id: row.id,
    query: row.query,
    expected: row.expected,
    keywordTop5: row.keyword.slice(0, 5),
    vectorTop5: row.vector.slice(0, 5),
    hybridTop5: row.hybrid.slice(0, 5),
    keywordRank: rankOf(row.keyword, row.expected),
    vectorRank: rankOf(row.vector, row.expected),
    hybridRank: rankOf(row.hybrid, row.expected),
  }))
  return { ok: failures.length === 0, model: EMBEDDING_MODEL, dims: EMBEDDING_DIMS, scores, baseline, failures, queries }
}

function rankOf(ranked, expected) {
  const want = new Set(expected)
  const index = ranked.findIndex((slug) => want.has(slug))
  return index < 0 ? null : index + 1
}

function printReport(report) {
  const line = (name, score) => `${name.padEnd(8)}  recall@5 ${round(score.recallAt5).toFixed(3)}   MRR ${round(score.mrr).toFixed(3)}`
  process.stdout.write(`${report.model} (${report.dims} numbers)\n`)
  process.stdout.write(`${line('keyword', report.scores.keyword)}\n`)
  process.stdout.write(`${line('vector', report.scores.vector)}\n`)
  process.stdout.write(`${line('hybrid', report.scores.hybrid)}\n`)
  for (const row of report.queries) {
    const mark = row.hybridRank && row.hybridRank <= 5 ? 'ok' : 'MISS'
    process.stdout.write(`${mark.padEnd(4)} ${row.id.padEnd(18)} keyword ${row.keywordRank ?? '-'}  vector ${row.vectorRank ?? '-'}  hybrid ${row.hybridRank ?? '-'}\n`)
  }
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
if (isMain) {
  const url = process.env.DATABASE_URL
  assertLocal(url)
  const pool = new pg.Pool({ connectionString: url })
  try {
    const report = await runEval(pool)
    printReport(report)
    const cutoff = await runCutoffEval(pool)
    printCutoff(cutoff)
    if (process.argv.includes('--json')) {
      process.stdout.write(`${JSON.stringify({
        model: report.model,
        dims: report.dims,
        scores: report.scores,
        queries: report.queries,
        cutoff: { cutoff: cutoff.cutoff, scores: cutoff.scores, distribution: cutoff.distribution },
      }, null, 2)}\n`)
    }
    if (!report.ok || !cutoff.ok) {
      process.stderr.write(`${JSON.stringify({ failures: [...report.failures, ...cutoff.failures] }, null, 2)}\n`)
      process.exit(1)
    }
  } finally {
    await pool.end()
  }
}
