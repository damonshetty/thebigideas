import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "facts" ADD COLUMN "source_note" varchar;
  ALTER TABLE "facts" ADD COLUMN "import_key" varchar;
  ALTER TABLE "leads" ADD COLUMN "checked_against" varchar;
  ALTER TABLE "leads" ADD COLUMN "checked_on" timestamp(3) with time zone;
  ALTER TABLE "leads" ADD COLUMN "import_key" varchar;
  CREATE UNIQUE INDEX "facts_import_key_idx" ON "facts" USING btree ("import_key");
  CREATE UNIQUE INDEX "leads_import_key_idx" ON "leads" USING btree ("import_key");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP INDEX "facts_import_key_idx";
  DROP INDEX "leads_import_key_idx";
  ALTER TABLE "facts" DROP COLUMN "source_note";
  ALTER TABLE "facts" DROP COLUMN "import_key";
  ALTER TABLE "leads" DROP COLUMN "checked_against";
  ALTER TABLE "leads" DROP COLUMN "checked_on";
  ALTER TABLE "leads" DROP COLUMN "import_key";`)
}
