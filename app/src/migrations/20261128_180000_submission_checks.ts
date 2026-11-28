import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'
import { SUBMISSION_COLUMNS_UP, SUBMISSION_EMBEDDINGS_DOWN, SUBMISSION_EMBEDDINGS_UP } from '../lib/submissions/schema.mjs'

/**
 * Smart submissions.
 * Moderator notes on the submission row, and one 384-number vector per saved submission.
 * The vector is deleted with the submission (ON DELETE CASCADE). Draft text is not stored.
 * The vector extension is left installed on the way down.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  for (const statement of [...SUBMISSION_EMBEDDINGS_UP, ...SUBMISSION_COLUMNS_UP]) await db.execute(sql.raw(statement))
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  for (const statement of SUBMISSION_EMBEDDINGS_DOWN) await db.execute(sql.raw(statement))
}
