/**
 * Download the free local embedding model into EMBEDDINGS_CACHE_DIR so the
 * production image can run offline. Azure embeddings are refused.
 * Used only during `docker build`. Not a secret.
 */
import { embedLocal, resetLocalModel } from '../src/lib/embeddings/model.mjs'
import { resolveEmbeddingsProvider } from '../src/lib/embeddings/provider.mjs'

if (resolveEmbeddingsProvider(process.env) === 'azure') {
  console.error('bake-embeddings-model: refusing Azure embeddings. Unset EMBEDDINGS_PROVIDER and EMBEDDINGS_ALLOW_LIVE.')
  process.exit(1)
}

const cache = process.env.EMBEDDINGS_CACHE_DIR
if (!cache) {
  console.error('bake-embeddings-model: set EMBEDDINGS_CACHE_DIR')
  process.exit(1)
}

const [vector] = await embedLocal(['bake'])
if (!Array.isArray(vector) || vector.length !== 384) {
  console.error('bake-embeddings-model: expected a 384-number vector')
  process.exit(1)
}
resetLocalModel()
console.log(`bake-embeddings-model: cached Xenova/all-MiniLM-L6-v2 in ${cache}`)
