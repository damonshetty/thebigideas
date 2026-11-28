import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'
import { SEARCH_EMBEDDINGS_DOWN, SEARCH_EMBEDDINGS_UP } from '../lib/embeddings/schema.mjs'

/**
 * Meaning-based search.
 * Enables pgvector and stores one 384-number vector per idea and per stored passage.
 * The HNSW indexes, and why they are not IVFFlat, are created by the statements in schema.mjs.
 * The vector extension is left installed on the way down: dropping it would fail if anything else used it.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  for (const statement of SEARCH_EMBEDDINGS_UP) await db.execute(sql.raw(statement))
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  for (const statement of SEARCH_EMBEDDINGS_DOWN) await db.execute(sql.raw(statement))
}
