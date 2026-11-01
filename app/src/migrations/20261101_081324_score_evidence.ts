import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "scores_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"facts_id" integer
  );
  
  ALTER TABLE "scores_rels" ADD CONSTRAINT "scores_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."scores"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "scores_rels" ADD CONSTRAINT "scores_rels_facts_fk" FOREIGN KEY ("facts_id") REFERENCES "public"."facts"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "scores_rels_order_idx" ON "scores_rels" USING btree ("order");
  CREATE INDEX "scores_rels_parent_idx" ON "scores_rels" USING btree ("parent_id");
  CREATE INDEX "scores_rels_path_idx" ON "scores_rels" USING btree ("path");
  CREATE INDEX "scores_rels_facts_id_idx" ON "scores_rels" USING btree ("facts_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "scores_rels" CASCADE;`)
}
