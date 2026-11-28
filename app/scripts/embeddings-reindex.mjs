/**
 * Rebuild meaning-search vectors for changed ideas and stored passages.
 * Local database on port 5544 only. No network call except the first download of the free local model.
 * Pass --allow-port to use another port on localhost (still refuses any other host).
 */
import fs from 'node:fs'
import pg from 'pg'
import { embedWithProvider } from '../src/lib/embeddings/provider.mjs'
import { reindex } from '../src/lib/embeddings/reindex.mjs'

const url = process.env.DATABASE_URL
  || (fs.existsSync(new URL('../.env', import.meta.url))
    ? fs.readFileSync(new URL('../.env', import.meta.url), 'utf8').match(/^DATABASE_URL=(.*)$/m)?.[1]
    : '')

function assertLocal(connectionString) {
  let parsed
  try {
    parsed = new URL(connectionString || '')
  } catch {
    console.error('refusing: DATABASE_URL is missing or not a URL')
    process.exit(1)
  }
  const host = parsed.hostname
  const port = parsed.port || '5432'
  const local = host === '127.0.0.1' || host === 'localhost'
  const allowPort = process.argv.includes('--allow-port')
  if (!local || (port !== '5544' && !allowPort)) {
    console.error('refusing: embeddings reindex only runs against the local database on port 5544')
    process.exit(1)
  }
}

assertLocal(url)
const pool = new pg.Pool({ connectionString: url })
try {
  const stats = await reindex(pool, {
    embed: (texts) => embedWithProvider(texts, { ...process.env, EMBEDDINGS_PROVIDER: process.env.EMBEDDINGS_PROVIDER || 'local' }),
    includePassages: true,
  })
  process.stdout.write(`${JSON.stringify(stats, null, 2)}\n`)
} finally {
  await pool.end()
}
