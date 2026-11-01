import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "method_versions" ADD COLUMN "previous_version" varchar;
  CREATE UNIQUE INDEX "method_versions_version_idx" ON "method_versions" USING btree ("version");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP INDEX "method_versions_version_idx";
  ALTER TABLE "method_versions" DROP COLUMN "previous_version";`)
}
