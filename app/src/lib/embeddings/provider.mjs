import { EMBEDDING_DIMS } from './constants.mjs'
import { embedLocal } from './model.mjs'

/**
 * Same shape as Ask the sources: local unless someone opts in.
 * Portfolio mode stays on the local model unless EMBEDDINGS_ALLOW_LIVE is exactly "true".
 * @param {Record<string, string | undefined>} [env]
 * @returns {'local' | 'azure'}
 */
export function resolveEmbeddingsProvider(env = process.env) {
  const want = String(env.EMBEDDINGS_PROVIDER || 'local').trim().toLowerCase()
  if (want !== 'azure') return 'local'
  if (String(env.PORTFOLIO_MODE) === 'true' && String(env.EMBEDDINGS_ALLOW_LIVE) !== 'true') return 'local'
  return 'azure'
}

/**
 * @param {string[]} texts
 * @param {Record<string, string | undefined>} [env]
 * @param {typeof fetch} [fetchImpl]
 */
export async function embedWithProvider(texts, env = process.env, fetchImpl = fetch) {
  if (!texts.length) return []
  if (resolveEmbeddingsProvider(env) === 'azure') return embedAzure(texts, env, fetchImpl)
  return embedLocal(texts)
}

/**
 * Optional Azure OpenAI embeddings. Never called unless the provider resolves to azure.
 * The deployment must return EMBEDDING_DIMS numbers (text-embedding-3-small can, via `dimensions`).
 * A wrong width is refused so it cannot be written beside the local vectors.
 */
export async function embedAzure(texts, env, fetchImpl = fetch) {
  const endpoint = String(env.AZURE_OPENAI_EMBEDDINGS_ENDPOINT || '').replace(/\/$/, '')
  const key = env.AZURE_OPENAI_EMBEDDINGS_API_KEY || ''
  const deployment = env.AZURE_OPENAI_EMBEDDINGS_DEPLOYMENT || ''
  const version = env.AZURE_OPENAI_EMBEDDINGS_API_VERSION || '2024-10-21'
  if (!endpoint || !key || !deployment) {
    const err = new Error('Azure embeddings is not configured')
    err.code = 'embeddings_not_configured'
    throw err
  }
  const url = `${endpoint}/openai/deployments/${encodeURIComponent(deployment)}/embeddings?api-version=${encodeURIComponent(version)}`
  const res = await fetchImpl(url, {
    method: 'POST',
    headers: { 'api-key': key, 'content-type': 'application/json' },
    body: JSON.stringify({ input: texts, dimensions: EMBEDDING_DIMS }),
  })
  if (!res.ok) {
    const err = new Error('Azure embeddings request failed')
    err.code = 'embeddings_provider_error'
    throw err
  }
  const json = await res.json()
  const rows = Array.isArray(json?.data) ? [...json.data].sort((a, b) => a.index - b.index) : []
  const vectors = rows.map((row) => row.embedding)
  if (vectors.length !== texts.length || vectors.some((v) => !Array.isArray(v) || v.length !== EMBEDDING_DIMS)) {
    const err = new Error(`Azure embeddings must return ${EMBEDDING_DIMS} numbers`)
    err.code = 'embeddings_bad_width'
    throw err
  }
  return vectors
}
