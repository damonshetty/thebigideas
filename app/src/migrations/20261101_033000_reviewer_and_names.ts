import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'
export async function up({ db }: MigrateUpArgs): Promise<void> {
  // EXAMPLE seed facts: record the seed admin (first admin user) as reviewer
  await db.execute(sql`UPDATE facts f SET confirmed_by_id = (SELECT r.parent_id FROM users_roles r WHERE r.value = 'admin' ORDER BY r.parent_id LIMIT 1),
    confirmed_at = COALESCE(f.confirmed_at, f.updated_at), confirm_note = COALESCE(f.confirm_note, 'EXAMPLE seed fact, confirmed by the seed admin')
    WHERE f.status = 'confirmed' AND f.confirmed_by_id IS NULL AND f.field LIKE 'EXAMPLE%'`)
  // Public names are now computed at render time from the member's current age group; drop stored snapshots for posts that still have a user
  await db.execute(sql`UPDATE comments SET author_name = NULL WHERE user_id IS NOT NULL`)
  await db.execute(sql`UPDATE arguments SET author_name = NULL WHERE user_id IS NOT NULL`)
}
export async function down(_: MigrateDownArgs): Promise<void> {}
