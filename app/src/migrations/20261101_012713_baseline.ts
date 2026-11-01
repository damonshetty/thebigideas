import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_categories_kind" AS ENUM('scored', 'new-ideas');
  CREATE TYPE "public"."enum_categories_objectivity" AS ENUM('high', 'medium', 'low');
  CREATE TYPE "public"."enum_categories_status" AS ENUM('draft', 'live');
  CREATE TYPE "public"."enum_ideas_credits_role" AS ENUM('inventor', 'founder', 'team', 'discoverer', 'organisation');
  CREATE TYPE "public"."enum_ideas_type" AS ENUM('invention', 'concept', 'business', 'social', 'scientific', 'user_submitted');
  CREATE TYPE "public"."enum_ideas_origin_date_precision" AS ENUM('day', 'month', 'year', 'decade', 'century', 'approx');
  CREATE TYPE "public"."enum_ideas_status" AS ENUM('draft', 'verified', 'published', 'hidden');
  CREATE TYPE "public"."enum_facts_kind" AS ENUM('impact', 'downside');
  CREATE TYPE "public"."enum_facts_supports" AS ENUM('reach', 'depth', 'longevity', 'enabling', 'recognition', 'originality');
  CREATE TYPE "public"."enum_facts_source_type" AS ENUM('official', 'primary', 'lead');
  CREATE TYPE "public"."enum_facts_status" AS ENUM('confirmed', 'contradicted', 'unconfirmed');
  CREATE TYPE "public"."enum_leads_outcome" AS ENUM('confirmed', 'contradicted', 'unconfirmed');
  CREATE TYPE "public"."enum_method_versions_criteria_key" AS ENUM('reach', 'depth', 'longevity', 'enabling', 'recognition', 'originality');
  CREATE TYPE "public"."enum_method_versions_scope" AS ENUM('global', 'category');
  CREATE TYPE "public"."enum_method_versions_status" AS ENUM('draft', 'trial', 'approved', 'retired');
  CREATE TYPE "public"."enum_method_versions_harms_handling" AS ENUM('undecided', 'note', 'deduction');
  CREATE TYPE "public"."enum_submissions_moderation_status" AS ENUM('pending', 'changes_requested', 'published', 'rejected', 'withdrawn');
  CREATE TYPE "public"."enum_comments_moderation_mode" AS ENUM('pre', 'post');
  CREATE TYPE "public"."enum_comments_status" AS ENUM('pending', 'published', 'hidden', 'rejected');
  CREATE TYPE "public"."enum_reports_target_collection" AS ENUM('ideas', 'comments', 'submissions');
  CREATE TYPE "public"."enum_reports_reason" AS ENUM('illegal', 'ip', 'defamation', 'personal_data', 'spam', 'other');
  CREATE TYPE "public"."enum_reports_status" AS ENUM('open', 'actioned', 'dismissed');
  CREATE TYPE "public"."enum_takedown_requests_kind" AS ENUM('featured_person', 'rights_holder', 'legal');
  CREATE TYPE "public"."enum_takedown_requests_status" AS ENUM('open', 'actioned', 'rejected');
  CREATE TYPE "public"."enum_users_roles" AS ENUM('admin', 'moderator', 'member');
  CREATE TYPE "public"."enum_users_age_band" AS ENUM('13-17', '18+');
  CREATE TYPE "public"."enum_users_status" AS ENUM('active', 'suspended');
  CREATE TABLE "categories" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"slug" varchar NOT NULL,
  	"kind" "enum_categories_kind" DEFAULT 'scored',
  	"parent_id" integer,
  	"description" varchar,
  	"objectivity" "enum_categories_objectivity",
  	"active_method_version_id" integer,
  	"order" numeric DEFAULT 100,
  	"status" "enum_categories_status" DEFAULT 'draft' NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "ideas_aliases" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"name" varchar
  );
  
  CREATE TABLE "ideas_credits" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"role" "enum_ideas_credits_role",
  	"source_url" varchar
  );
  
  CREATE TABLE "ideas" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"slug" varchar NOT NULL,
  	"is_example" boolean DEFAULT false,
  	"type" "enum_ideas_type" NOT NULL,
  	"summary" varchar,
  	"origin_date" varchar,
  	"origin_date_precision" "enum_ideas_origin_date_precision",
  	"origin_place" varchar,
  	"wikidata_qid" varchar,
  	"status" "enum_ideas_status" DEFAULT 'draft' NOT NULL,
  	"submission_id" integer,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "ideas_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"categories_id" integer
  );
  
  CREATE TABLE "facts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"idea_id" integer NOT NULL,
  	"field" varchar NOT NULL,
  	"kind" "enum_facts_kind" DEFAULT 'impact' NOT NULL,
  	"supports" "enum_facts_supports",
  	"value" varchar,
  	"unit" varchar,
  	"source_url" varchar NOT NULL,
  	"source_type" "enum_facts_source_type" NOT NULL,
  	"checked_on" timestamp(3) with time zone NOT NULL,
  	"verified_by" varchar,
  	"status" "enum_facts_status" DEFAULT 'unconfirmed' NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "leads" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"idea_id" integer,
  	"note" varchar NOT NULL,
  	"url" varchar,
  	"outcome" "enum_leads_outcome" DEFAULT 'unconfirmed',
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "method_versions_criteria" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"key" "enum_method_versions_criteria_key" NOT NULL,
  	"label" varchar NOT NULL,
  	"measures" varchar,
  	"evidence" varchar,
  	"weight" numeric NOT NULL
  );
  
  CREATE TABLE "method_versions" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"version" varchar NOT NULL,
  	"scope" "enum_method_versions_scope" DEFAULT 'global',
  	"category_id" integer,
  	"status" "enum_method_versions_status" DEFAULT 'draft' NOT NULL,
  	"harms_handling" "enum_method_versions_harms_handling" DEFAULT 'undecided',
  	"approved_by" varchar,
  	"approved_at" timestamp(3) with time zone,
  	"changelog" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "scores_sub_scores" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"key" varchar NOT NULL,
  	"value" numeric
  );
  
  CREATE TABLE "scores" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"idea_id" integer NOT NULL,
  	"method_version_id" integer NOT NULL,
  	"is_example" boolean DEFAULT false,
  	"total" numeric,
  	"uncertainty_low" numeric,
  	"uncertainty_high" numeric,
  	"inputs_hash" varchar,
  	"computed_at" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "submissions" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"submitter_id" integer NOT NULL,
  	"title" varchar NOT NULL,
  	"description" varchar NOT NULL,
  	"category_id" integer,
  	"link" varchar,
  	"decl_originator" boolean DEFAULT false NOT NULL,
  	"decl_no_confidential" boolean DEFAULT false NOT NULL,
  	"decl_licence" boolean DEFAULT false NOT NULL,
  	"ip_warning_acknowledged" boolean DEFAULT false NOT NULL,
  	"licence_version" varchar NOT NULL,
  	"licence_accepted_at" timestamp(3) with time zone NOT NULL,
  	"moderation_status" "enum_submissions_moderation_status" DEFAULT 'pending',
  	"moderator_notes" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "votes" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"user_id" integer NOT NULL,
  	"idea_id" integer NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "comments" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"user_id" integer NOT NULL,
  	"idea_id" integer NOT NULL,
  	"parent_id" integer,
  	"author_name" varchar,
  	"body" varchar NOT NULL,
  	"moderation_mode" "enum_comments_moderation_mode",
  	"status" "enum_comments_status" DEFAULT 'pending',
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "reports" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"target_collection" "enum_reports_target_collection" NOT NULL,
  	"target_id" varchar NOT NULL,
  	"reason" "enum_reports_reason" NOT NULL,
  	"details" varchar,
  	"reporter_id" integer,
  	"status" "enum_reports_status" DEFAULT 'open',
  	"resolution" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "moderation_log" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"target_collection" varchar NOT NULL,
  	"target_id" varchar NOT NULL,
  	"action" varchar NOT NULL,
  	"reason" varchar,
  	"moderator_id" integer,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "takedown_requests" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"kind" "enum_takedown_requests_kind" NOT NULL,
  	"contact_email" varchar NOT NULL,
  	"url" varchar NOT NULL,
  	"details" varchar NOT NULL,
  	"status" "enum_takedown_requests_status" DEFAULT 'open',
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "page_hits" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"day" varchar NOT NULL,
  	"path" varchar NOT NULL,
  	"count" numeric DEFAULT 0,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "users_roles" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_users_roles",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "users_sessions" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"created_at" timestamp(3) with time zone,
  	"expires_at" timestamp(3) with time zone NOT NULL
  );
  
  CREATE TABLE "users" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"display_name" varchar,
  	"age_band" "enum_users_age_band",
  	"privacy_public_profile" boolean DEFAULT false,
  	"privacy_direct_messages" boolean DEFAULT false,
  	"privacy_share_location" boolean DEFAULT false,
  	"privacy_personalised_ads" boolean DEFAULT false,
  	"age_confirmed_min" numeric,
  	"age_confirmed_at" timestamp(3) with time zone,
  	"terms_version" varchar,
  	"status" "enum_users_status" DEFAULT 'active',
  	"deletion_requested_at" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"email" varchar NOT NULL,
  	"reset_password_token" varchar,
  	"reset_password_expiration" timestamp(3) with time zone,
  	"salt" varchar,
  	"hash" varchar,
  	"reset_password_requested_at" timestamp(3) with time zone,
  	"_verified" boolean,
  	"_verificationtoken" varchar,
  	"login_attempts" numeric DEFAULT 0,
  	"lock_until" timestamp(3) with time zone
  );
  
  CREATE TABLE "media" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"alt" varchar NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"url" varchar,
  	"thumbnail_u_r_l" varchar,
  	"filename" varchar,
  	"mime_type" varchar,
  	"filesize" numeric,
  	"width" numeric,
  	"height" numeric,
  	"focal_x" numeric,
  	"focal_y" numeric
  );
  
  CREATE TABLE "payload_kv" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar NOT NULL,
  	"data" jsonb NOT NULL
  );
  
  CREATE TABLE "payload_locked_documents" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"global_slug" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_locked_documents_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"categories_id" integer,
  	"ideas_id" integer,
  	"facts_id" integer,
  	"leads_id" integer,
  	"method_versions_id" integer,
  	"scores_id" integer,
  	"submissions_id" integer,
  	"votes_id" integer,
  	"comments_id" integer,
  	"reports_id" integer,
  	"moderation_log_id" integer,
  	"takedown_requests_id" integer,
  	"page_hits_id" integer,
  	"users_id" integer,
  	"media_id" integer
  );
  
  CREATE TABLE "payload_preferences" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar,
  	"value" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_preferences_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer
  );
  
  CREATE TABLE "payload_migrations" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"batch" numeric,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "categories" ADD CONSTRAINT "categories_parent_id_categories_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."categories"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "categories" ADD CONSTRAINT "categories_active_method_version_id_method_versions_id_fk" FOREIGN KEY ("active_method_version_id") REFERENCES "public"."method_versions"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "ideas_aliases" ADD CONSTRAINT "ideas_aliases_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."ideas"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "ideas_credits" ADD CONSTRAINT "ideas_credits_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."ideas"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "ideas" ADD CONSTRAINT "ideas_submission_id_submissions_id_fk" FOREIGN KEY ("submission_id") REFERENCES "public"."submissions"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "ideas_rels" ADD CONSTRAINT "ideas_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."ideas"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "ideas_rels" ADD CONSTRAINT "ideas_rels_categories_fk" FOREIGN KEY ("categories_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "facts" ADD CONSTRAINT "facts_idea_id_ideas_id_fk" FOREIGN KEY ("idea_id") REFERENCES "public"."ideas"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "leads" ADD CONSTRAINT "leads_idea_id_ideas_id_fk" FOREIGN KEY ("idea_id") REFERENCES "public"."ideas"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "method_versions_criteria" ADD CONSTRAINT "method_versions_criteria_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."method_versions"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "method_versions" ADD CONSTRAINT "method_versions_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "scores_sub_scores" ADD CONSTRAINT "scores_sub_scores_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."scores"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "scores" ADD CONSTRAINT "scores_idea_id_ideas_id_fk" FOREIGN KEY ("idea_id") REFERENCES "public"."ideas"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "scores" ADD CONSTRAINT "scores_method_version_id_method_versions_id_fk" FOREIGN KEY ("method_version_id") REFERENCES "public"."method_versions"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "submissions" ADD CONSTRAINT "submissions_submitter_id_users_id_fk" FOREIGN KEY ("submitter_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "submissions" ADD CONSTRAINT "submissions_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "votes" ADD CONSTRAINT "votes_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "votes" ADD CONSTRAINT "votes_idea_id_ideas_id_fk" FOREIGN KEY ("idea_id") REFERENCES "public"."ideas"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "comments" ADD CONSTRAINT "comments_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "comments" ADD CONSTRAINT "comments_idea_id_ideas_id_fk" FOREIGN KEY ("idea_id") REFERENCES "public"."ideas"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "comments" ADD CONSTRAINT "comments_parent_id_comments_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."comments"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "reports" ADD CONSTRAINT "reports_reporter_id_users_id_fk" FOREIGN KEY ("reporter_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "moderation_log" ADD CONSTRAINT "moderation_log_moderator_id_users_id_fk" FOREIGN KEY ("moderator_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "users_roles" ADD CONSTRAINT "users_roles_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "users_sessions" ADD CONSTRAINT "users_sessions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_locked_documents"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_categories_fk" FOREIGN KEY ("categories_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_ideas_fk" FOREIGN KEY ("ideas_id") REFERENCES "public"."ideas"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_facts_fk" FOREIGN KEY ("facts_id") REFERENCES "public"."facts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_leads_fk" FOREIGN KEY ("leads_id") REFERENCES "public"."leads"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_method_versions_fk" FOREIGN KEY ("method_versions_id") REFERENCES "public"."method_versions"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_scores_fk" FOREIGN KEY ("scores_id") REFERENCES "public"."scores"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_submissions_fk" FOREIGN KEY ("submissions_id") REFERENCES "public"."submissions"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_votes_fk" FOREIGN KEY ("votes_id") REFERENCES "public"."votes"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_comments_fk" FOREIGN KEY ("comments_id") REFERENCES "public"."comments"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_reports_fk" FOREIGN KEY ("reports_id") REFERENCES "public"."reports"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_moderation_log_fk" FOREIGN KEY ("moderation_log_id") REFERENCES "public"."moderation_log"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_takedown_requests_fk" FOREIGN KEY ("takedown_requests_id") REFERENCES "public"."takedown_requests"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_page_hits_fk" FOREIGN KEY ("page_hits_id") REFERENCES "public"."page_hits"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_preferences"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  CREATE UNIQUE INDEX "categories_slug_idx" ON "categories" USING btree ("slug");
  CREATE INDEX "categories_parent_idx" ON "categories" USING btree ("parent_id");
  CREATE INDEX "categories_active_method_version_idx" ON "categories" USING btree ("active_method_version_id");
  CREATE INDEX "categories_updated_at_idx" ON "categories" USING btree ("updated_at");
  CREATE INDEX "categories_created_at_idx" ON "categories" USING btree ("created_at");
  CREATE INDEX "ideas_aliases_order_idx" ON "ideas_aliases" USING btree ("_order");
  CREATE INDEX "ideas_aliases_parent_id_idx" ON "ideas_aliases" USING btree ("_parent_id");
  CREATE INDEX "ideas_credits_order_idx" ON "ideas_credits" USING btree ("_order");
  CREATE INDEX "ideas_credits_parent_id_idx" ON "ideas_credits" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "ideas_slug_idx" ON "ideas" USING btree ("slug");
  CREATE INDEX "ideas_submission_idx" ON "ideas" USING btree ("submission_id");
  CREATE INDEX "ideas_updated_at_idx" ON "ideas" USING btree ("updated_at");
  CREATE INDEX "ideas_created_at_idx" ON "ideas" USING btree ("created_at");
  CREATE INDEX "ideas_rels_order_idx" ON "ideas_rels" USING btree ("order");
  CREATE INDEX "ideas_rels_parent_idx" ON "ideas_rels" USING btree ("parent_id");
  CREATE INDEX "ideas_rels_path_idx" ON "ideas_rels" USING btree ("path");
  CREATE INDEX "ideas_rels_categories_id_idx" ON "ideas_rels" USING btree ("categories_id");
  CREATE INDEX "facts_idea_idx" ON "facts" USING btree ("idea_id");
  CREATE INDEX "facts_updated_at_idx" ON "facts" USING btree ("updated_at");
  CREATE INDEX "facts_created_at_idx" ON "facts" USING btree ("created_at");
  CREATE INDEX "leads_idea_idx" ON "leads" USING btree ("idea_id");
  CREATE INDEX "leads_updated_at_idx" ON "leads" USING btree ("updated_at");
  CREATE INDEX "leads_created_at_idx" ON "leads" USING btree ("created_at");
  CREATE INDEX "method_versions_criteria_order_idx" ON "method_versions_criteria" USING btree ("_order");
  CREATE INDEX "method_versions_criteria_parent_id_idx" ON "method_versions_criteria" USING btree ("_parent_id");
  CREATE INDEX "method_versions_category_idx" ON "method_versions" USING btree ("category_id");
  CREATE INDEX "method_versions_updated_at_idx" ON "method_versions" USING btree ("updated_at");
  CREATE INDEX "method_versions_created_at_idx" ON "method_versions" USING btree ("created_at");
  CREATE INDEX "scores_sub_scores_order_idx" ON "scores_sub_scores" USING btree ("_order");
  CREATE INDEX "scores_sub_scores_parent_id_idx" ON "scores_sub_scores" USING btree ("_parent_id");
  CREATE INDEX "scores_idea_idx" ON "scores" USING btree ("idea_id");
  CREATE INDEX "scores_method_version_idx" ON "scores" USING btree ("method_version_id");
  CREATE INDEX "scores_updated_at_idx" ON "scores" USING btree ("updated_at");
  CREATE INDEX "scores_created_at_idx" ON "scores" USING btree ("created_at");
  CREATE INDEX "submissions_submitter_idx" ON "submissions" USING btree ("submitter_id");
  CREATE INDEX "submissions_category_idx" ON "submissions" USING btree ("category_id");
  CREATE INDEX "submissions_updated_at_idx" ON "submissions" USING btree ("updated_at");
  CREATE INDEX "submissions_created_at_idx" ON "submissions" USING btree ("created_at");
  CREATE INDEX "votes_user_idx" ON "votes" USING btree ("user_id");
  CREATE INDEX "votes_idea_idx" ON "votes" USING btree ("idea_id");
  CREATE INDEX "votes_updated_at_idx" ON "votes" USING btree ("updated_at");
  CREATE INDEX "votes_created_at_idx" ON "votes" USING btree ("created_at");
  CREATE UNIQUE INDEX "user_idea_idx" ON "votes" USING btree ("user_id","idea_id");
  CREATE INDEX "comments_user_idx" ON "comments" USING btree ("user_id");
  CREATE INDEX "comments_idea_idx" ON "comments" USING btree ("idea_id");
  CREATE INDEX "comments_parent_idx" ON "comments" USING btree ("parent_id");
  CREATE INDEX "comments_updated_at_idx" ON "comments" USING btree ("updated_at");
  CREATE INDEX "comments_created_at_idx" ON "comments" USING btree ("created_at");
  CREATE INDEX "reports_reporter_idx" ON "reports" USING btree ("reporter_id");
  CREATE INDEX "reports_updated_at_idx" ON "reports" USING btree ("updated_at");
  CREATE INDEX "reports_created_at_idx" ON "reports" USING btree ("created_at");
  CREATE INDEX "moderation_log_moderator_idx" ON "moderation_log" USING btree ("moderator_id");
  CREATE INDEX "moderation_log_updated_at_idx" ON "moderation_log" USING btree ("updated_at");
  CREATE INDEX "moderation_log_created_at_idx" ON "moderation_log" USING btree ("created_at");
  CREATE INDEX "takedown_requests_updated_at_idx" ON "takedown_requests" USING btree ("updated_at");
  CREATE INDEX "takedown_requests_created_at_idx" ON "takedown_requests" USING btree ("created_at");
  CREATE INDEX "page_hits_updated_at_idx" ON "page_hits" USING btree ("updated_at");
  CREATE INDEX "page_hits_created_at_idx" ON "page_hits" USING btree ("created_at");
  CREATE UNIQUE INDEX "day_path_idx" ON "page_hits" USING btree ("day","path");
  CREATE INDEX "users_roles_order_idx" ON "users_roles" USING btree ("order");
  CREATE INDEX "users_roles_parent_idx" ON "users_roles" USING btree ("parent_id");
  CREATE INDEX "users_sessions_order_idx" ON "users_sessions" USING btree ("_order");
  CREATE INDEX "users_sessions_parent_id_idx" ON "users_sessions" USING btree ("_parent_id");
  CREATE INDEX "users_updated_at_idx" ON "users" USING btree ("updated_at");
  CREATE INDEX "users_created_at_idx" ON "users" USING btree ("created_at");
  CREATE UNIQUE INDEX "users_email_idx" ON "users" USING btree ("email");
  CREATE INDEX "media_updated_at_idx" ON "media" USING btree ("updated_at");
  CREATE INDEX "media_created_at_idx" ON "media" USING btree ("created_at");
  CREATE UNIQUE INDEX "media_filename_idx" ON "media" USING btree ("filename");
  CREATE UNIQUE INDEX "payload_kv_key_idx" ON "payload_kv" USING btree ("key");
  CREATE INDEX "payload_locked_documents_global_slug_idx" ON "payload_locked_documents" USING btree ("global_slug");
  CREATE INDEX "payload_locked_documents_updated_at_idx" ON "payload_locked_documents" USING btree ("updated_at");
  CREATE INDEX "payload_locked_documents_created_at_idx" ON "payload_locked_documents" USING btree ("created_at");
  CREATE INDEX "payload_locked_documents_rels_order_idx" ON "payload_locked_documents_rels" USING btree ("order");
  CREATE INDEX "payload_locked_documents_rels_parent_idx" ON "payload_locked_documents_rels" USING btree ("parent_id");
  CREATE INDEX "payload_locked_documents_rels_path_idx" ON "payload_locked_documents_rels" USING btree ("path");
  CREATE INDEX "payload_locked_documents_rels_categories_id_idx" ON "payload_locked_documents_rels" USING btree ("categories_id");
  CREATE INDEX "payload_locked_documents_rels_ideas_id_idx" ON "payload_locked_documents_rels" USING btree ("ideas_id");
  CREATE INDEX "payload_locked_documents_rels_facts_id_idx" ON "payload_locked_documents_rels" USING btree ("facts_id");
  CREATE INDEX "payload_locked_documents_rels_leads_id_idx" ON "payload_locked_documents_rels" USING btree ("leads_id");
  CREATE INDEX "payload_locked_documents_rels_method_versions_id_idx" ON "payload_locked_documents_rels" USING btree ("method_versions_id");
  CREATE INDEX "payload_locked_documents_rels_scores_id_idx" ON "payload_locked_documents_rels" USING btree ("scores_id");
  CREATE INDEX "payload_locked_documents_rels_submissions_id_idx" ON "payload_locked_documents_rels" USING btree ("submissions_id");
  CREATE INDEX "payload_locked_documents_rels_votes_id_idx" ON "payload_locked_documents_rels" USING btree ("votes_id");
  CREATE INDEX "payload_locked_documents_rels_comments_id_idx" ON "payload_locked_documents_rels" USING btree ("comments_id");
  CREATE INDEX "payload_locked_documents_rels_reports_id_idx" ON "payload_locked_documents_rels" USING btree ("reports_id");
  CREATE INDEX "payload_locked_documents_rels_moderation_log_id_idx" ON "payload_locked_documents_rels" USING btree ("moderation_log_id");
  CREATE INDEX "payload_locked_documents_rels_takedown_requests_id_idx" ON "payload_locked_documents_rels" USING btree ("takedown_requests_id");
  CREATE INDEX "payload_locked_documents_rels_page_hits_id_idx" ON "payload_locked_documents_rels" USING btree ("page_hits_id");
  CREATE INDEX "payload_locked_documents_rels_users_id_idx" ON "payload_locked_documents_rels" USING btree ("users_id");
  CREATE INDEX "payload_locked_documents_rels_media_id_idx" ON "payload_locked_documents_rels" USING btree ("media_id");
  CREATE INDEX "payload_preferences_key_idx" ON "payload_preferences" USING btree ("key");
  CREATE INDEX "payload_preferences_updated_at_idx" ON "payload_preferences" USING btree ("updated_at");
  CREATE INDEX "payload_preferences_created_at_idx" ON "payload_preferences" USING btree ("created_at");
  CREATE INDEX "payload_preferences_rels_order_idx" ON "payload_preferences_rels" USING btree ("order");
  CREATE INDEX "payload_preferences_rels_parent_idx" ON "payload_preferences_rels" USING btree ("parent_id");
  CREATE INDEX "payload_preferences_rels_path_idx" ON "payload_preferences_rels" USING btree ("path");
  CREATE INDEX "payload_preferences_rels_users_id_idx" ON "payload_preferences_rels" USING btree ("users_id");
  CREATE INDEX "payload_migrations_updated_at_idx" ON "payload_migrations" USING btree ("updated_at");
  CREATE INDEX "payload_migrations_created_at_idx" ON "payload_migrations" USING btree ("created_at");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "categories" CASCADE;
  DROP TABLE "ideas_aliases" CASCADE;
  DROP TABLE "ideas_credits" CASCADE;
  DROP TABLE "ideas" CASCADE;
  DROP TABLE "ideas_rels" CASCADE;
  DROP TABLE "facts" CASCADE;
  DROP TABLE "leads" CASCADE;
  DROP TABLE "method_versions_criteria" CASCADE;
  DROP TABLE "method_versions" CASCADE;
  DROP TABLE "scores_sub_scores" CASCADE;
  DROP TABLE "scores" CASCADE;
  DROP TABLE "submissions" CASCADE;
  DROP TABLE "votes" CASCADE;
  DROP TABLE "comments" CASCADE;
  DROP TABLE "reports" CASCADE;
  DROP TABLE "moderation_log" CASCADE;
  DROP TABLE "takedown_requests" CASCADE;
  DROP TABLE "page_hits" CASCADE;
  DROP TABLE "users_roles" CASCADE;
  DROP TABLE "users_sessions" CASCADE;
  DROP TABLE "users" CASCADE;
  DROP TABLE "media" CASCADE;
  DROP TABLE "payload_kv" CASCADE;
  DROP TABLE "payload_locked_documents" CASCADE;
  DROP TABLE "payload_locked_documents_rels" CASCADE;
  DROP TABLE "payload_preferences" CASCADE;
  DROP TABLE "payload_preferences_rels" CASCADE;
  DROP TABLE "payload_migrations" CASCADE;
  DROP TYPE "public"."enum_categories_kind";
  DROP TYPE "public"."enum_categories_objectivity";
  DROP TYPE "public"."enum_categories_status";
  DROP TYPE "public"."enum_ideas_credits_role";
  DROP TYPE "public"."enum_ideas_type";
  DROP TYPE "public"."enum_ideas_origin_date_precision";
  DROP TYPE "public"."enum_ideas_status";
  DROP TYPE "public"."enum_facts_kind";
  DROP TYPE "public"."enum_facts_supports";
  DROP TYPE "public"."enum_facts_source_type";
  DROP TYPE "public"."enum_facts_status";
  DROP TYPE "public"."enum_leads_outcome";
  DROP TYPE "public"."enum_method_versions_criteria_key";
  DROP TYPE "public"."enum_method_versions_scope";
  DROP TYPE "public"."enum_method_versions_status";
  DROP TYPE "public"."enum_method_versions_harms_handling";
  DROP TYPE "public"."enum_submissions_moderation_status";
  DROP TYPE "public"."enum_comments_moderation_mode";
  DROP TYPE "public"."enum_comments_status";
  DROP TYPE "public"."enum_reports_target_collection";
  DROP TYPE "public"."enum_reports_reason";
  DROP TYPE "public"."enum_reports_status";
  DROP TYPE "public"."enum_takedown_requests_kind";
  DROP TYPE "public"."enum_takedown_requests_status";
  DROP TYPE "public"."enum_users_roles";
  DROP TYPE "public"."enum_users_age_band";
  DROP TYPE "public"."enum_users_status";`)
}
