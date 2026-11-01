import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_ideas_credit_type" AS ENUM('single', 'shared', 'disputed', 'unknown');
  ALTER TYPE "public"."enum_ideas_credits_role" ADD VALUE 'co-inventor' BEFORE 'founder';
  ALTER TYPE "public"."enum_ideas_credits_role" ADD VALUE 'contributor';
  ALTER TABLE "ideas_credits" ADD COLUMN "contribution" varchar;
  ALTER TABLE "ideas_credits" ADD COLUMN "source_title" varchar;
  ALTER TABLE "ideas_credits" ADD COLUMN "checked_on" timestamp(3) with time zone;
  ALTER TABLE "ideas" ADD COLUMN "credit_type" "enum_ideas_credit_type" DEFAULT 'unknown';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "ideas_credits" ALTER COLUMN "role" SET DATA TYPE text;
  DROP TYPE "public"."enum_ideas_credits_role";
  CREATE TYPE "public"."enum_ideas_credits_role" AS ENUM('inventor', 'founder', 'team', 'discoverer', 'organisation');
  ALTER TABLE "ideas_credits" ALTER COLUMN "role" SET DATA TYPE "public"."enum_ideas_credits_role" USING "role"::"public"."enum_ideas_credits_role";
  ALTER TABLE "ideas_credits" DROP COLUMN "contribution";
  ALTER TABLE "ideas_credits" DROP COLUMN "source_title";
  ALTER TABLE "ideas_credits" DROP COLUMN "checked_on";
  ALTER TABLE "ideas" DROP COLUMN "credit_type";
  DROP TYPE "public"."enum_ideas_credit_type";`)
}
