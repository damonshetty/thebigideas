import { createHash } from 'node:crypto'

/** Stable hash of the text we store and embed. A changed hash is the only reason to call the model again. */
export function contentHash(value) {
  return createHash('sha256').update(JSON.stringify(value)).digest('hex')
}

/**
 * Decide which stored rows to re-embed and which to delete.
 * @param {Map<string, string>} existingHashes doc id -> content hash
 * @param {{docId: string, hash: string}[]} docs
 */
export function planSync(existingHashes, docs) {
  const keep = new Set()
  const todo = []
  for (const doc of docs) {
    keep.add(doc.docId)
    if (existingHashes.get(doc.docId) !== doc.hash) todo.push(doc)
  }
  const remove = []
  for (const id of existingHashes.keys()) if (!keep.has(id)) remove.push(id)
  return { todo, remove, unchanged: docs.length - todo.length }
}
