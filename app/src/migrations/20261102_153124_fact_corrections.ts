import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_fact_corrections_status" AS ENUM('pending', 'used_as_lead', 'rejected');
  ALTER TYPE "public"."enum_reports_target_collection" ADD VALUE 'facts';
  CREATE TABLE "fact_corrections" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"fact_id" integer NOT NULL,
  	"user_id" integer NOT NULL,
  	"source_url" varchar,
  	"note" varchar NOT NULL,
  	"from_minor" boolean DEFAULT false,
  	"status" "enum_fact_corrections_status" DEFAULT 'pending',
  	"moderator_notes" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "fact_corrections_id" integer;
  ALTER TABLE "fact_corrections" ADD CONSTRAINT "fact_corrections_fact_id_facts_id_fk" FOREIGN KEY ("fact_id") REFERENCES "public"."facts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "fact_corrections" ADD CONSTRAINT "fact_corrections_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "fact_corrections_fact_idx" ON "fact_corrections" USING btree ("fact_id");
  CREATE INDEX "fact_corrections_user_idx" ON "fact_corrections" USING btree ("user_id");
  CREATE INDEX "fact_corrections_updated_at_idx" ON "fact_corrections" USING btree ("updated_at");
  CREATE INDEX "fact_corrections_created_at_idx" ON "fact_corrections" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_fact_corrections_fk" FOREIGN KEY ("fact_corrections_id") REFERENCES "public"."fact_corrections"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_fact_corrections_id_idx" ON "payload_locked_documents_rels" USING btree ("fact_corrections_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "fact_corrections" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "fact_corrections" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_fact_corrections_fk";
  
  ALTER TABLE "reports" ALTER COLUMN "target_collection" SET DATA TYPE text;
  DROP TYPE "public"."enum_reports_target_collection";
  CREATE TYPE "public"."enum_reports_target_collection" AS ENUM('ideas', 'comments', 'submissions', 'arguments');
  ALTER TABLE "reports" ALTER COLUMN "target_collection" SET DATA TYPE "public"."enum_reports_target_collection" USING "target_collection"::"public"."enum_reports_target_collection";
  DROP INDEX "payload_locked_documents_rels_fact_corrections_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "fact_corrections_id";
  DROP TYPE "public"."enum_fact_corrections_status";`)
}
