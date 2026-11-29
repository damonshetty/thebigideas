import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { getPayload, type Payload } from 'payload'
import config from '@payload-config'
import { credentialsPath, SUGGESTION_NOTE, SUBMISSION_TITLE, type RunFile } from './run-file'
import { assertConnectedDatabase, assertNoForeignRows, assertThrowawayDatabase } from './throwaway-db'

const MEMBER_EMAIL = 'e2e-member@example.test'
const MODERATOR_EMAIL = 'e2e-moderator@example.test'
const IDEA_SLUG = 'e2e-fixture-idea'
const FACT_KEY = 'e2e-fixture-fact'
const EMAILS = [MEMBER_EMAIL, MODERATOR_EMAIL]

function password() {
  return `E2e-${crypto.randomBytes(18).toString('base64url')}`
}

async function tablesReady(pool: { query(sql: string): Promise<{ rows: Record<string, unknown>[] }> }) {
  const { rows } = await pool.query(`select to_regclass('public.users') as users, to_regclass('public.ideas') as ideas`)
  return Boolean(rows[0]?.users && rows[0]?.ideas)
}

async function upsertUser(payload: Payload, data: { email: string; password: string; roles: string[]; displayName: string }) {
  const found = await payload.find({ collection: 'users', where: { email: { equals: data.email } }, limit: 1, overrideAccess: true })
  const doc = { email: data.email, password: data.password, roles: data.roles, displayName: data.displayName, ageBand: '18+', status: 'active', _verified: true }
  if (found.docs[0]) await payload.update({ collection: 'users', id: found.docs[0].id, overrideAccess: true, data: doc as never })
  else await payload.create({ collection: 'users', overrideAccess: true, data: doc as never })
}

async function ensureFixture(payload: Payload) {
  const cats = await payload.find({ collection: 'categories', where: { slug: { equals: 'e2e-fixture' } }, limit: 1, overrideAccess: true })
  const category = cats.docs[0] ?? await payload.create({ collection: 'categories', overrideAccess: true, data: {
    name: 'E2E fixture', slug: 'e2e-fixture', kind: 'scored', description: 'Temporary category for browser checks. Not a real category.', status: 'live', order: 900,
  } as never })
  const ideas = await payload.find({ collection: 'ideas', where: { slug: { equals: IDEA_SLUG } }, limit: 1, overrideAccess: true })
  const idea = ideas.docs[0] ?? await payload.create({ collection: 'ideas', overrideAccess: true, data: {
    title: 'E2E fixture idea (not real)', slug: IDEA_SLUG, type: 'concept', categories: [category.id], status: 'published', isExample: false,
    summary: 'Temporary idea so the suggest page can be opened. Not a real idea.',
  } as never })
  const facts = await payload.find({ collection: 'facts', where: { importKey: { equals: FACT_KEY } }, limit: 1, overrideAccess: true })
  const fact = facts.docs[0] ?? await payload.create({ collection: 'facts', overrideAccess: true, data: {
    idea: idea.id, field: 'E2E fixture fact (not real)', kind: 'impact', value: '0', unit: 'example',
    sourceUrl: 'https://example.org/e2e-fixture', sourceType: 'official', checkedOn: new Date().toISOString(),
    status: 'confirmed', importKey: FACT_KEY, confirmNote: 'Temporary fact for browser checks. Not real.',
  } as never })
  return fact.id
}

export default async function globalSetup() {
  if (!process.env.PAYLOAD_SECRET || process.env.PAYLOAD_SECRET.length < 16) {
    throw new Error('Refusing to run: PAYLOAD_SECRET is missing. The test script generates one and it is not stored in git.')
  }
  assertThrowawayDatabase()
  const payload = await getPayload({ config })
  try {
    const pool = (payload.db as unknown as { pool: { query(sql: string, args?: unknown[]): Promise<{ rows: Record<string, unknown>[] }> } }).pool
    await assertConnectedDatabase(pool)
    if (await tablesReady(pool)) await assertNoForeignRows(pool, EMAILS, IDEA_SLUG)
    await payload.db.migrate()
    await assertNoForeignRows(pool, EMAILS, IDEA_SLUG)
    const memberPassword = password()
    const moderatorPassword = password()
    await upsertUser(payload, { email: MEMBER_EMAIL, password: memberPassword, roles: ['member'], displayName: 'E2E member' })
    await upsertUser(payload, { email: MODERATOR_EMAIL, password: moderatorPassword, roles: ['moderator'], displayName: 'E2E moderator' })
    const factId = await ensureFixture(payload)
    const file = credentialsPath()
    const body: RunFile = {
      member: { email: MEMBER_EMAIL, password: memberPassword, displayName: 'E2E member' },
      moderator: { email: MODERATOR_EMAIL, password: moderatorPassword, displayName: 'E2E moderator' },
      suggestPath: `/suggest/${factId}`,
      submissionTitle: SUBMISSION_TITLE,
      suggestionNote: SUGGESTION_NOTE,
    }
    fs.writeFileSync(file, JSON.stringify(body), { mode: 0o600 })
    fs.chmodSync(file, 0o600)
    if ((fs.statSync(file).mode & 0o077) !== 0) throw new Error('Refusing to leave test passwords in a file other people can read.')
    console.log('Seeded a throwaway member and a throwaway moderator. Their passwords were generated for this run and were not printed.')
  } finally {
    await payload.destroy()
  }
}

const invokedDirectly = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))
if (invokedDirectly) {
  globalSetup().then(() => process.exit(0)).catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error)
    process.exit(1)
  })
}
