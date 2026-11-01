import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'
// Results of scripts/linkcheck.mjs (one row per source URL). Not a Payload collection: written only by the script, read by /data-quality.
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`CREATE TABLE IF NOT EXISTS "source_checks" ("url" text PRIMARY KEY, "http" integer, "verdict" text NOT NULL, "final_url" text, "err" text, "checked_at" timestamptz NOT NULL DEFAULT now());`)
}
export async function down({ db }: MigrateDownArgs): Promise<void> { await db.execute(sql`DROP TABLE IF EXISTS "source_checks";`) }
