import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_facts_source_type" ADD VALUE 'secondary' BEFORE 'lead';
  ALTER TABLE "facts" ADD COLUMN "confirmed_by_id" integer;
  ALTER TABLE "facts" ADD COLUMN "confirmed_at" timestamp(3) with time zone;
  ALTER TABLE "facts" ADD COLUMN "confirm_note" varchar;
  ALTER TABLE "facts" ADD CONSTRAINT "facts_confirmed_by_id_users_id_fk" FOREIGN KEY ("confirmed_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "facts_confirmed_by_idx" ON "facts" USING btree ("confirmed_by_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "facts" DROP CONSTRAINT "facts_confirmed_by_id_users_id_fk";
  
  ALTER TABLE "facts" ALTER COLUMN "source_type" SET DATA TYPE text;
  DROP TYPE "public"."enum_facts_source_type";
  CREATE TYPE "public"."enum_facts_source_type" AS ENUM('official', 'primary', 'lead');
  ALTER TABLE "facts" ALTER COLUMN "source_type" SET DATA TYPE "public"."enum_facts_source_type" USING "source_type"::"public"."enum_facts_source_type";
  DROP INDEX "facts_confirmed_by_idx";
  ALTER TABLE "facts" DROP COLUMN "confirmed_by_id";
  ALTER TABLE "facts" DROP COLUMN "confirmed_at";
  ALTER TABLE "facts" DROP COLUMN "confirm_note";`)
}
