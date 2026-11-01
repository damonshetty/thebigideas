import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_idea_links_relation" AS ENUM('built_on', 'improved_on', 'combined', 'inspired_by', 'enabled_by');
  CREATE TYPE "public"."enum_idea_links_status" AS ENUM('lead', 'confirmed', 'hidden');
  CREATE TYPE "public"."enum_arguments_side" AS ENUM('for', 'against');
  CREATE TYPE "public"."enum_arguments_kind" AS ENUM('sourced', 'opinion');
  CREATE TYPE "public"."enum_arguments_status" AS ENUM('pending', 'published', 'rejected', 'hidden');
  ALTER TYPE "public"."enum_reports_target_collection" ADD VALUE 'arguments';
  CREATE TABLE "idea_links" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"from_id" integer NOT NULL,
  	"relation" "enum_idea_links_relation" NOT NULL,
  	"to_id" integer NOT NULL,
  	"note" varchar,
  	"source_url" varchar,
  	"source_title" varchar,
  	"checked_on" timestamp(3) with time zone,
  	"lead_from" varchar,
  	"status" "enum_idea_links_status" DEFAULT 'lead' NOT NULL,
  	"is_example" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "arguments" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"idea_id" integer NOT NULL,
  	"side" "enum_arguments_side" NOT NULL,
  	"kind" "enum_arguments_kind" DEFAULT 'opinion' NOT NULL,
  	"text" varchar NOT NULL,
  	"fact_id" integer,
  	"source_url" varchar,
  	"source_title" varchar,
  	"checked_on" timestamp(3) with time zone,
  	"user_id" integer,
  	"author_name" varchar,
  	"status" "enum_arguments_status" DEFAULT 'pending' NOT NULL,
  	"is_example" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "idea_links_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "arguments_id" integer;
  ALTER TABLE "idea_links" ADD CONSTRAINT "idea_links_from_id_ideas_id_fk" FOREIGN KEY ("from_id") REFERENCES "public"."ideas"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "idea_links" ADD CONSTRAINT "idea_links_to_id_ideas_id_fk" FOREIGN KEY ("to_id") REFERENCES "public"."ideas"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "arguments" ADD CONSTRAINT "arguments_idea_id_ideas_id_fk" FOREIGN KEY ("idea_id") REFERENCES "public"."ideas"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "arguments" ADD CONSTRAINT "arguments_fact_id_facts_id_fk" FOREIGN KEY ("fact_id") REFERENCES "public"."facts"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "arguments" ADD CONSTRAINT "arguments_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "idea_links_from_idx" ON "idea_links" USING btree ("from_id");
  CREATE INDEX "idea_links_to_idx" ON "idea_links" USING btree ("to_id");
  CREATE INDEX "idea_links_updated_at_idx" ON "idea_links" USING btree ("updated_at");
  CREATE INDEX "idea_links_created_at_idx" ON "idea_links" USING btree ("created_at");
  CREATE INDEX "arguments_idea_idx" ON "arguments" USING btree ("idea_id");
  CREATE INDEX "arguments_fact_idx" ON "arguments" USING btree ("fact_id");
  CREATE INDEX "arguments_user_idx" ON "arguments" USING btree ("user_id");
  CREATE INDEX "arguments_updated_at_idx" ON "arguments" USING btree ("updated_at");
  CREATE INDEX "arguments_created_at_idx" ON "arguments" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_idea_links_fk" FOREIGN KEY ("idea_links_id") REFERENCES "public"."idea_links"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_arguments_fk" FOREIGN KEY ("arguments_id") REFERENCES "public"."arguments"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_idea_links_id_idx" ON "payload_locked_documents_rels" USING btree ("idea_links_id");
  CREATE INDEX "payload_locked_documents_rels_arguments_id_idx" ON "payload_locked_documents_rels" USING btree ("arguments_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "idea_links" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "arguments" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "idea_links" CASCADE;
  DROP TABLE "arguments" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_idea_links_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_arguments_fk";
  
  ALTER TABLE "reports" ALTER COLUMN "target_collection" SET DATA TYPE text;
  DROP TYPE "public"."enum_reports_target_collection";
  CREATE TYPE "public"."enum_reports_target_collection" AS ENUM('ideas', 'comments', 'submissions');
  ALTER TABLE "reports" ALTER COLUMN "target_collection" SET DATA TYPE "public"."enum_reports_target_collection" USING "target_collection"::"public"."enum_reports_target_collection";
  DROP INDEX "payload_locked_documents_rels_idea_links_id_idx";
  DROP INDEX "payload_locked_documents_rels_arguments_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "idea_links_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "arguments_id";
  DROP TYPE "public"."enum_idea_links_relation";
  DROP TYPE "public"."enum_idea_links_status";
  DROP TYPE "public"."enum_arguments_side";
  DROP TYPE "public"."enum_arguments_kind";
  DROP TYPE "public"."enum_arguments_status";`)
}
