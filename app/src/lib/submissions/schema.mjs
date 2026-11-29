/**
 * Shared by the Payload migration and the unit tests.
 * One vector per saved submission. Draft text typed into the form is not stored.
 * ON DELETE CASCADE: the vector is deleted with the submission row and is not kept longer.
 * The vector is 384 numbers from the title and description only (the same width as idea search).
 * Exact nearest-neighbour, not HNSW and not IVFFlat: the queue is small, and an exact
 * comparison is the right tool for a duplicate flag. HNSW on search_embeddings is unchanged.
 */
export const SUBMISSION_EMBEDDINGS_UP = [
  `CREATE EXTENSION IF NOT EXISTS vector`,
  `CREATE TABLE IF NOT EXISTS submission_embeddings (
    submission_id integer PRIMARY KEY REFERENCES submissions (id) ON DELETE CASCADE,
    model text NOT NULL,
    content_hash text NOT NULL,
    embedding vector(384) NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `COMMENT ON TABLE submission_embeddings IS 'Derived from the submission title and description only, for duplicate checks. Not a score. Not used for advertising or recommendations. Draft checks are not written here. Deleted automatically when the submission row is deleted (ON DELETE CASCADE), including when an unpublished submission is removed with the member account. A published submission kept under the Submission Licence keeps this vector with it, with no member id stored in the vector.'`,
]

export const SUBMISSION_COLUMNS_UP = [
  `ALTER TABLE submissions ADD COLUMN IF NOT EXISTS screen_flags varchar`,
  `ALTER TABLE submissions ADD COLUMN IF NOT EXISTS suggested_category_slug varchar`,
  `ALTER TABLE submissions ADD COLUMN IF NOT EXISTS duplicate_matches jsonb`,
  `ALTER TABLE submissions ADD COLUMN IF NOT EXISTS screen_version varchar`,
  `ALTER TABLE submissions ADD COLUMN IF NOT EXISTS embedding_stored boolean DEFAULT false`,
]

export const SUBMISSION_EMBEDDINGS_DOWN = [
  `ALTER TABLE submissions DROP COLUMN IF EXISTS embedding_stored`,
  `ALTER TABLE submissions DROP COLUMN IF EXISTS screen_version`,
  `ALTER TABLE submissions DROP COLUMN IF EXISTS duplicate_matches`,
  `ALTER TABLE submissions DROP COLUMN IF EXISTS suggested_category_slug`,
  `ALTER TABLE submissions DROP COLUMN IF EXISTS screen_flags`,
  `DROP TABLE IF EXISTS submission_embeddings`,
]

export async function applyStatements(db, statements) {
  for (const statement of statements) await db.query(statement)
}
