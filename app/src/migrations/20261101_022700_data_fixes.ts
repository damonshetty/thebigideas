import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'
// Data-only: research imports become unconfirmed (staff must confirm each); ethw.org (IEEE wiki) is a secondary source;
// members aged 13-17 are shown as "Member" on existing comments and For/Against points.
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`UPDATE facts SET status = 'unconfirmed', verified_by = 'Research pass 1 Nov 2026 (awaiting staff confirmation)' WHERE import_key IS NOT NULL AND confirmed_by_id IS NULL AND status = 'confirmed'`)
  await db.execute(sql`UPDATE facts SET source_type = 'secondary' WHERE source_url ~* '^https?://(www\\.)?ethw\\.org/'`)
  await db.execute(sql`UPDATE comments c SET author_name = 'Member' FROM users u WHERE u.id = c.user_id AND u.age_band = '13-17'`)
  await db.execute(sql`UPDATE arguments a SET author_name = 'Member' FROM users u WHERE u.id = a.user_id AND u.age_band = '13-17'`)
}
export async function down({ db }: MigrateDownArgs): Promise<void> {
  // Not reversible on purpose: re-run the importer then confirm facts through the staff action.
}
