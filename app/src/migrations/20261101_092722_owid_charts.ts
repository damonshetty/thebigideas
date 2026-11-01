import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "ideas_owid_charts" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"url" varchar NOT NULL,
  	"title" varchar NOT NULL,
  	"why" varchar
  );
  
  ALTER TABLE "ideas_owid_charts" ADD CONSTRAINT "ideas_owid_charts_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."ideas"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "ideas_owid_charts_order_idx" ON "ideas_owid_charts" USING btree ("_order");
  CREATE INDEX "ideas_owid_charts_parent_id_idx" ON "ideas_owid_charts" USING btree ("_parent_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "ideas_owid_charts" CASCADE;`)
}
