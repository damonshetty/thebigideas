/**
 * Shared by the Payload migration and by the retrieval eval, so the two cannot drift.
 * Statements are executed one at a time.
 */
export const SEARCH_EMBEDDINGS_UP = [
  `CREATE EXTENSION IF NOT EXISTS vector`,
  `CREATE TABLE IF NOT EXISTS search_embeddings (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    kind text NOT NULL CHECK (kind IN ('idea', 'passage')),
    doc_id text NOT NULL,
    slug text NOT NULL,
    idea_id integer,
    title text NOT NULL DEFAULT '',
    body text NOT NULL DEFAULT '',
    search_vector tsvector GENERATED ALWAYS AS (
      setweight(to_tsvector('english', coalesce(title, '')), 'A') ||
      setweight(to_tsvector('english', coalesce(body, '')), 'B')
    ) STORED,
    content_hash text NOT NULL,
    model text NOT NULL,
    embedding vector(384) NOT NULL,
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT search_embeddings_kind_doc_model_key UNIQUE (kind, doc_id, model)
  )`,
  `CREATE INDEX IF NOT EXISTS search_embeddings_idea_id_idx ON search_embeddings (idea_id)`,
  `CREATE INDEX IF NOT EXISTS search_embeddings_slug_idx ON search_embeddings (slug)`,
  `CREATE INDEX IF NOT EXISTS search_embeddings_fts_idx ON search_embeddings USING gin (search_vector)`,
  `CREATE INDEX IF NOT EXISTS search_embeddings_idea_hnsw_idx
    ON search_embeddings USING hnsw (embedding vector_cosine_ops)
    WITH (m = 16, ef_construction = 64)
    WHERE kind = 'idea'`,
  `CREATE INDEX IF NOT EXISTS search_embeddings_passage_hnsw_idx
    ON search_embeddings USING hnsw (embedding vector_cosine_ops)
    WITH (m = 16, ef_construction = 64)
    WHERE kind = 'passage'`,
  `COMMENT ON INDEX search_embeddings_idea_hnsw_idx IS 'HNSW cosine index, not IVFFlat. The catalogue is a few hundred rows. IVFFlat wants about one list per thousand rows, so it would collapse to a single list and needs a training sample before it is useful. HNSW is a graph index: it answers nearest-neighbour queries on a small table with no training step. Cosine distance matches the normalised MiniLM vectors.'`,
  `DO $$
  BEGIN
    IF to_regclass('public.ideas') IS NOT NULL
       AND NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'search_embeddings_idea_id_fk') THEN
      ALTER TABLE search_embeddings
        ADD CONSTRAINT search_embeddings_idea_id_fk
        FOREIGN KEY (idea_id) REFERENCES ideas (id) ON DELETE SET NULL;
    END IF;
  END $$`,
]

export const SEARCH_EMBEDDINGS_DOWN = [
  `DROP INDEX IF EXISTS search_embeddings_passage_hnsw_idx`,
  `DROP INDEX IF EXISTS search_embeddings_idea_hnsw_idx`,
  `DROP INDEX IF EXISTS search_embeddings_fts_idx`,
  `DROP INDEX IF EXISTS search_embeddings_slug_idx`,
  `DROP INDEX IF EXISTS search_embeddings_idea_id_idx`,
  `DROP TABLE IF EXISTS search_embeddings`,
]

export async function applyStatements(db, statements) {
  for (const statement of statements) await db.query(statement)
}
