/** Member self-service: data export (UK GDPR Art. 15/20) and account deletion (Art. 17).
 *  Raw SQL in one transaction so a deletion is all-or-nothing. */
type Client = { query(sql: string, args?: unknown[]): Promise<{ rows: any[]; rowCount?: number | null }>; release?(): void }
type Pool = { connect(): Promise<Client & { release(): void }> }

export const EXPORT_VERSION = 1
export async function exportAccount(db: Client, userId: number) {
  const one = async (sql: string) => (await db.query(sql, [userId])).rows
  const [user] = await one(`SELECT id, email, display_name, age_band, age_confirmed_min, age_confirmed_at, terms_version, status, _verified AS email_verified,
      privacy_public_profile, privacy_direct_messages, privacy_share_location, privacy_personalised_ads, created_at, updated_at,
      (SELECT array_agg(value::text) FROM users_roles r WHERE r.parent_id = users.id) AS roles FROM users WHERE id = $1`)
  if (!user) return null
  return {
    format: 'thebigideas-account-export', version: EXPORT_VERSION, exportedAt: new Date().toISOString(),
    notes: ['Password hashes, security tokens and login-attempt counters are not included (security data).',
      'We do not store your date of birth, location or IP-address history. Short-lived rate-limit counters expire within hours.',
      'A list of numbers made from a submitted idea, and the moderator’s check notes, are not included. The numbers are deleted with that submission. The words you wrote are included above.'],
    account: user,
    arguments: await one(`SELECT a.created_at, a.side, a.text, a.status, i.slug AS idea FROM arguments a JOIN ideas i ON i.id = a.idea_id WHERE a.user_id = $1 ORDER BY a.created_at`),
    votes: await one(`SELECT v.created_at, i.slug AS idea, i.title AS idea_title FROM votes v JOIN ideas i ON i.id = v.idea_id WHERE v.user_id = $1 ORDER BY v.created_at`),
    comments: await one(`SELECT c.id, c.created_at, c.status, c.body, c.parent_id, i.slug AS idea FROM comments c JOIN ideas i ON i.id = c.idea_id WHERE c.user_id = $1 ORDER BY c.created_at`),
    submissions: await one(`SELECT id, created_at, title, description, link, moderation_status, licence_version, licence_accepted_at FROM submissions WHERE submitter_id = $1 ORDER BY created_at`),
    factCorrections: await one(`SELECT created_at, dealt_at, fact_id, source_url, note, status FROM fact_corrections WHERE user_id = $1 ORDER BY created_at`),
    reportsFiled: await one(`SELECT created_at, target_collection, target_id, reason, details, status FROM reports WHERE reporter_id = $1 ORDER BY created_at`),
  }
}

export type DeleteSummary = { votes: number; commentsDeleted: number; commentsAnonymised: number; submissionsDeleted: number; submissionsKeptUnderLicence: number; reportsUnlinked: number; correctionsDeleted: number }
export async function deleteAccount(pool: Pool, userId: number): Promise<DeleteSummary> {
  const c = await pool.connect()
  try {
    await c.query('BEGIN')
    const roles = (await c.query(`SELECT value::text v FROM users_roles WHERE parent_id = $1`, [userId])).rows.map((r) => r.v)
    if (roles.some((r) => r !== 'member')) throw Object.assign(new Error('Staff accounts must be removed by another admin.'), { code: 'STAFF' })
    const n = (r: { rowCount?: number | null }) => r.rowCount ?? 0
    const votes = n(await c.query('DELETE FROM votes WHERE user_id = $1', [userId]))
    await c.query("DELETE FROM arguments WHERE user_id = $1 AND kind = 'opinion'", [userId]) // member opinion points are personal data; removed
    // Comments others replied to: keep the thread, remove the words and the link to the person.
    const commentsAnonymised = n(await c.query(`UPDATE comments SET user_id = NULL, author_name = 'Former member', body = '[Removed: the member deleted their account.]', updated_at = now()
      WHERE user_id = $1 AND EXISTS (SELECT 1 FROM comments r WHERE r.parent_id = comments.id)`, [userId]))
    const commentsDeleted = n(await c.query('DELETE FROM comments WHERE user_id = $1', [userId]))
    // Unpublished submission vectors go with those rows. Published ones stay with the licensed text. The table is missing until the migration has run.
    if ((await c.query(`SELECT to_regclass('public.submission_embeddings') AS name`)).rows[0]?.name) {
      await c.query(`DELETE FROM submission_embeddings WHERE submission_id IN (SELECT id FROM submissions WHERE submitter_id = $1 AND moderation_status IS DISTINCT FROM 'published')`, [userId])
    }
    // Published submissions are licensed under the Submission Licence: keep the idea, unlink the person.
    const submissionsKeptUnderLicence = n(await c.query(`UPDATE submissions SET submitter_id = NULL, updated_at = now() WHERE submitter_id = $1 AND moderation_status = 'published'`, [userId]))
    const submissionsDeleted = n(await c.query('DELETE FROM submissions WHERE submitter_id = $1', [userId]))
    const reportsUnlinked = n(await c.query('UPDATE reports SET reporter_id = NULL WHERE reporter_id = $1', [userId]))
    const correctionsDeleted = n(await c.query('DELETE FROM fact_corrections WHERE user_id = $1', [userId]))
    await c.query(`DELETE FROM rate_limit_events WHERE key LIKE $1`, [`%:u${userId}`])
    const gone = n(await c.query('DELETE FROM users WHERE id = $1', [userId]))
    if (!gone) throw Object.assign(new Error('No such account.'), { code: 'NOTFOUND' })
    await c.query(`INSERT INTO moderation_log (target_collection, target_id, action, reason, updated_at, created_at) VALUES ('users', $1, 'account_deleted_by_member', 'Self-service deletion; personal data removed.', now(), now())`, [String(userId)])
    await c.query('COMMIT')
    return { votes, commentsDeleted, commentsAnonymised, submissionsDeleted, submissionsKeptUnderLicence, reportsUnlinked, correctionsDeleted }
  } catch (e) { await c.query('ROLLBACK').catch(() => {}); throw e } finally { c.release() }
}
