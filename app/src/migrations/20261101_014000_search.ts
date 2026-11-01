import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'
// Fuzzy search across idea titles, aliases and summaries (pg_trgm; unaccent for accents). Both ship with Supabase.
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    CREATE EXTENSION IF NOT EXISTS pg_trgm;
    CREATE EXTENSION IF NOT EXISTS unaccent;
    CREATE INDEX IF NOT EXISTS ideas_title_trgm_idx ON ideas USING gin (lower(title) gin_trgm_ops);
    CREATE INDEX IF NOT EXISTS ideas_aliases_name_trgm_idx ON ideas_aliases USING gin (lower(name) gin_trgm_ops);`)
}
export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`DROP INDEX IF EXISTS ideas_title_trgm_idx; DROP INDEX IF EXISTS ideas_aliases_name_trgm_idx;`)
}
