import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { EMBEDDING_DIMS, EMBEDDING_MODEL } from './constants.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const DEFAULT_CACHE = path.resolve(HERE, '../../../.cache/transformers')

let extractorPromise

async function extractor() {
  if (!extractorPromise) {
    extractorPromise = (async () => {
      const { pipeline, env } = await import('@xenova/transformers')
      env.cacheDir = process.env.EMBEDDINGS_CACHE_DIR || DEFAULT_CACHE
      env.useBrowserCache = false
      env.allowLocalModels = true
      env.allowRemoteModels = process.env.EMBEDDINGS_OFFLINE === '1' ? false : true
      return pipeline('feature-extraction', EMBEDDING_MODEL, { quantized: true })
    })()
  }
  return extractorPromise
}

function vectorOf(result) {
  const width = result.dims[result.dims.length - 1]
  if (width !== EMBEDDING_DIMS) {
    throw new Error(`local model returned ${width} dimensions, expected ${EMBEDDING_DIMS}`)
  }
  const data = result.data
  return Array.from(data.slice(data.length - width))
}

/**
 * Embed texts one at a time. A batch pads every row to the longest text, and that
 * padding moves the numbers enough to swap two close matches (measured on "jabs").
 * One at a time is stable. The catalogue is small enough that this stays quick.
 * @param {string[]} texts
 * @returns {Promise<number[][]>}
 */
export async function embedLocal(texts) {
  if (!texts.length) return []
  const run = await extractor()
  const out = []
  for (const text of texts) {
    const result = await run(String(text ?? ''), { pooling: 'mean', normalize: true })
    out.push(vectorOf(result))
  }
  return out
}

/** Test hook. Production code never needs to drop the loaded model. */
export function resetLocalModel() {
  extractorPromise = undefined
}
