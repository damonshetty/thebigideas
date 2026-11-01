import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'
// Shared store for rate limits and the hit throttle (replaces the per-process in-memory map).
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "rate_limit_events" ("id" bigserial PRIMARY KEY, "key" varchar(200) NOT NULL, "at" timestamptz NOT NULL DEFAULT now());
    CREATE INDEX IF NOT EXISTS "rate_limit_events_key_at_idx" ON "rate_limit_events" ("key", "at");`)
}
export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`DROP TABLE IF EXISTS "rate_limit_events";`)
}
