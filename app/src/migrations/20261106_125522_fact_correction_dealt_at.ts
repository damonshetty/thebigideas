import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/** Add dealt_at: set when a suggestion is kept as a lead or rejected. Used by the 12-month retention purge. */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "fact_corrections" ADD COLUMN "dealt_at" timestamp(3) with time zone;
    -- Backfill already-dealt rows so the purge clock starts from when they were last updated.
    UPDATE "fact_corrections" SET "dealt_at" = "updated_at"
      WHERE "status" IN ('used_as_lead', 'rejected') AND "dealt_at" IS NULL;
    CREATE INDEX "fact_corrections_dealt_at_idx" ON "fact_corrections" USING btree ("dealt_at");
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    DROP INDEX IF EXISTS "fact_corrections_dealt_at_idx";
    ALTER TABLE "fact_corrections" DROP COLUMN IF EXISTS "dealt_at";
  `)
}
