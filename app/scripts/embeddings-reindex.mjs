/**
 * Rebuild meaning-search vectors for changed ideas and stored passages.
 * Uses the free local model only. Azure is refused.
 * By default this only touches the local database on port 5544.
 * Pass --allow-port to use another port on localhost.
 * Pass --allow-remote to write to MIGRATE_DATABASE_URL (direct or session
 * connection, port 5432). That is how the Supabase database is filled.
 * The transaction pooler (port 6543) is refused. The URL is never printed.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import pg from 'pg'
import { embedWithProvider, resolveEmbeddingsProvider } from '../src/lib/embeddings/provider.mjs'
import { reindex } from '../src/lib/embeddings/reindex.mjs'

function readDotEnvUrl() {
  const file = new URL('../.env', import.meta.url)
  if (!fs.existsSync(file)) return ''
  return fs.readFileSync(file, 'utf8').match(/^DATABASE_URL=(.*)$/m)?.[1] || ''
}

export function reindexPlan(env, argv) {
  const allowRemote = argv.includes('--allow-remote')
  const allowPort = argv.includes('--allow-port')
  if (resolveEmbeddingsProvider(env) === 'azure') {
    return { error: 'refusing: embeddings are built with the local model. Unset EMBEDDINGS_PROVIDER and EMBEDDINGS_ALLOW_LIVE.' }
  }
  const connectionString = allowRemote ? (env.MIGRATE_DATABASE_URL || '') : (env.DATABASE_URL || readDotEnvUrl())
  let parsed
  try {
    parsed = new URL(connectionString || '')
  } catch {
    return { error: allowRemote
      ? 'refusing: set MIGRATE_DATABASE_URL to the direct or session connection (port 5432). Do not use port 6543.'
      : 'refusing: DATABASE_URL is missing or not a URL' }
  }
  const host = parsed.hostname
  const port = parsed.port || '5432'
  const local = host === '127.0.0.1' || host === 'localhost' || host === '::1'
  if (port === '6543' || /(?:\?|&)pgbouncer=true(?:&|$)/.test(connectionString)) {
    return { error: 'refusing: port 6543 is the transaction pooler. Build the vectors on the direct or session connection (port 5432).' }
  }
  if (!allowRemote && (!local || (port !== '5544' && !allowPort))) {
    return { error: 'refusing: embeddings reindex only runs against the local database on port 5544' }
  }
  return { connectionString }
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
if (isMain) {
  const plan = reindexPlan(process.env, process.argv)
  if (plan.error) {
    console.error(plan.error)
    process.exit(1)
  }
  const pool = new pg.Pool({ connectionString: plan.connectionString })
  try {
    const stats = await reindex(pool, {
      embed: (texts) => embedWithProvider(texts, { ...process.env, EMBEDDINGS_PROVIDER: 'local', EMBEDDINGS_ALLOW_LIVE: '' }),
      includePassages: true,
    })
    process.stdout.write(`${JSON.stringify(stats, null, 2)}\n`)
  } finally {
    await pool.end()
  }
}
