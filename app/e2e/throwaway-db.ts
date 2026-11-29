/**
 * These browser checks may only talk to a throwaway database.
 * They never read app/.env and they never use the database on Damon's PC (port 5544).
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const THROWAWAY_DATABASE = 'tbi_e2e'
/** Postgres on the PC that runs the local preview. Never use it from these checks. */
export const PC_DATABASE_PORT = '5544'
const LOOPBACK = new Set(['localhost', '127.0.0.1', '::1', '[::1]'])

export type ThrowawayTarget = { hostname: string; port: string; database: string }

const loopback = (host: string) => LOOPBACK.has(host)

export function assertThrowawayDatabase(env: NodeJS.ProcessEnv = process.env, opts: { envFile?: string | false } = {}): ThrowawayTarget {
  if (env.TBI_E2E_THROWAY !== '1') {
    throw new Error('Refusing to run: set TBI_E2E_THROWAY=1 only for a throwaway Postgres container. These checks never use the database on your PC.')
  }
  const raw = env.DATABASE_URL
  if (!raw) throw new Error('Refusing to run: DATABASE_URL is not set. These checks never read app/.env.')
  let url: URL
  try { url = new URL(raw) } catch { throw new Error('Refusing to run: DATABASE_URL is not a valid URL.') }
  if (url.protocol !== 'postgres:' && url.protocol !== 'postgresql:') throw new Error('Refusing to run: DATABASE_URL is not a Postgres URL.')
  if (!loopback(url.hostname)) throw new Error(`Refusing to run: database host "${url.hostname}" is not on this computer.`)
  if (!url.port) throw new Error('Refusing to run: DATABASE_URL has no port. A missing port is too easy to mix up with another database.')
  if (url.port === PC_DATABASE_PORT) throw new Error('Refusing to run: port 5544 is the database on your PC.')
  const database = decodeURIComponent(url.pathname.replace(/^\//, ''))
  if (database !== THROWAWAY_DATABASE) throw new Error(`Refusing to run: database "${database}" is not the throwaway database ${THROWAWAY_DATABASE}.`)
  const envFile = opts.envFile === undefined ? path.resolve(process.cwd(), '.env') : opts.envFile
  if (envFile && fs.existsSync(envFile)) {
    const text = fs.readFileSync(envFile, 'utf8')
    const match = text.match(/^DATABASE_URL=(.*)$/m)
    if (match) {
      let configured: URL | null = null
      try { configured = new URL(match[1].trim().replace(/^['"]|['"]$/g, '')) } catch { configured = null }
      if (configured) {
        const sameHost = configured.hostname === url.hostname || (loopback(configured.hostname) && loopback(url.hostname))
        const samePort = (configured.port || '5432') === url.port
        const sameDb = decodeURIComponent(configured.pathname.replace(/^\//, '')) === database
        if (sameHost && samePort && sameDb) throw new Error('Refusing to run: DATABASE_URL is the same database as app/.env.')
      }
    }
  }
  return { hostname: url.hostname, port: url.port, database }
}

type Queryable = { query(sql: string, args?: unknown[]): Promise<{ rows: Record<string, unknown>[] }> }

/** After connecting: confirm the server is the throwaway database, and not port 5544 behind a tunnel. */
export async function assertConnectedDatabase(pool: Queryable) {
  const { rows } = await pool.query('select current_database() as db, inet_server_port()::text as port')
  const db = String(rows[0]?.db ?? '')
  const port = String(rows[0]?.port ?? '')
  if (db !== THROWAWAY_DATABASE) throw new Error(`Refusing to run: the connected database is "${db}", not ${THROWAWAY_DATABASE}.`)
  if (port === PC_DATABASE_PORT) throw new Error('Refusing to run: the database server is on port 5544, which is the database on your PC.')
}

/** Stop before any migration or insert if this database already holds someone else's accounts or ideas. */
export async function assertNoForeignRows(pool: Queryable, emails: string[], ideaSlug: string) {
  const { rows } = await pool.query(
    `select
       (select count(*)::int from users where email <> all($1::text[])) as other_users,
       (select count(*)::int from ideas where slug <> $2) as other_ideas`,
    [emails, ideaSlug],
  )
  const otherUsers = Number(rows[0]?.other_users ?? 0)
  const otherIdeas = Number(rows[0]?.other_ideas ?? 0)
  if (otherUsers > 0 || otherIdeas > 0) {
    throw new Error('Refusing to run: this database already has accounts or ideas that the signed-in checks did not create.')
  }
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))
if (isMain) {
  const target = assertThrowawayDatabase()
  console.log(`Throwaway database "${target.database}" on port ${target.port}.`)
}
