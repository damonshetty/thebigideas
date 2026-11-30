import fs from 'node:fs'

/**
 * Postgres pool settings for local Postgres and for Supabase on Vercel or
 * Azure App Service.
 *
 * Local development (127.0.0.1:5544, or any localhost URL) gets only the
 * connection string, which is what the app has always used.
 *
 * Remote URLs always use SSL. On Vercel, or whenever the URL is Supabase's
 * transaction pooler (port 6543) and the process is not Azure App Service, the
 * pool is one connection, idle connections are dropped quickly. That fits a
 * short-lived serverless function.
 *
 * On Azure App Service (`WEBSITE_INSTANCE_ID` is set) the Node process stays
 * up, so the pool keeps a few connections (five). Prefer the session pooler
 * (port 5432 on the pooler host) for DATABASE_URL there. The transaction
 * pooler still works, with the same small pool.
 *
 * Supabase's shared transaction pooler does not keep session state. Payload
 * uses node-postgres (`pg`) through Drizzle. `pg` has no `prepare: false`
 * switch (that option belongs to Postgres.js). It sends an unnamed statement
 * per query. Migrations must not use port 6543; they need the direct
 * connection or the session pooler.
 */
export type DatabasePoolConfig = {
  connectionString: string
  max?: number
  idleTimeoutMillis?: number
  allowExitOnIdle?: boolean
  connectionTimeoutMillis?: number
  ssl?: { rejectUnauthorized: boolean; ca?: string }
}

type Env = Record<string, string | undefined>

export function readEnv(env: Env, name: string): string {
  return env[name] || ''
}

export function isLocalDatabaseUrl(connectionString: string): boolean {
  if (!connectionString) return true
  const host = databaseHost(connectionString)
  return host === 'localhost' || host === '127.0.0.1' || host === '::1'
}

/** Supabase shared pooler in transaction mode, or an explicit pgbouncer flag. */
export function isTransactionPooler(connectionString: string): boolean {
  if (!connectionString) return false
  if (databasePort(connectionString) === '6543') return true
  return /(?:\?|&)pgbouncer=true(?:&|$)/.test(connectionString)
}

/**
 * Why a URL must not be used for `payload migrate` or pg_dump.
 * Empty string when the URL is a direct connection or the session pooler.
 */
export function migrationTargetProblem(connectionString: string): string {
  if (!connectionString) {
    return 'Set MIGRATE_DATABASE_URL or pass --database-url. Use the direct connection (port 5432 on db.<project-ref>.supabase.co) or the session pooler (port 5432 on the pooler host). Do not use the transaction pooler (port 6543).'
  }
  if (isTransactionPooler(connectionString)) {
    return 'That URL is the transaction pooler (port 6543). Migrations, pg_dump and pg_restore need a direct connection or the session pooler, both on port 5432. The running site may use port 6543; Azure App Service should prefer the session pooler.'
  }
  return ''
}

export function databasePoolConfig(env: Env = process.env): DatabasePoolConfig {
  const connectionString = readEnv(env, 'DATABASE_URL')
  const pool: DatabasePoolConfig = { connectionString }
  if (isLocalDatabaseUrl(connectionString)) return pool
  // Encrypt the connection. When the project CA is supplied (DATABASE_SSL_CA,
  // a PEM or a file path; or DATABASE_SSL_CA_FILE / PGSSLROOTCERT), verify the
  // server certificate. The CA is not stored in git. Without it this matches
  // Supabase's sslmode=require: encrypted, but the certificate is not checked.
  pool.ssl = sslConfig(env)
  pool.connectionTimeoutMillis = 10_000
  if (isAzureAppService(env)) {
    // One always-on B1 instance. Five connections is enough for this site and
    // stays kind to Supabase's pooler.
    pool.max = 5
    pool.idleTimeoutMillis = 30_000
    return pool
  }
  if (readEnv(env, 'VERCEL') === '1' || isTransactionPooler(connectionString)) {
    pool.max = 1
    pool.idleTimeoutMillis = 1_000
    pool.allowExitOnIdle = true
  }
  return pool
}

/** Azure App Service sets this on every instance. */
export function isAzureAppService(env: Env = process.env): boolean {
  return Boolean(readEnv(env, 'WEBSITE_INSTANCE_ID'))
}


function sslConfig(env: Env): NonNullable<DatabasePoolConfig['ssl']> {
  const ca = readSslCa(env)
  if (ca) return { rejectUnauthorized: true, ca }
  return { rejectUnauthorized: false }
}

/** PEM text, or a path to a PEM file. Empty when nothing was supplied. */
export function readSslCa(env: Env = process.env): string {
  const raw = readEnv(env, 'DATABASE_SSL_CA')
  if (raw.includes('BEGIN CERTIFICATE')) return raw
  const file = (raw && !raw.includes('\n') ? raw : '') || readEnv(env, 'DATABASE_SSL_CA_FILE') || readEnv(env, 'PGSSLROOTCERT')
  if (!file) return ''
  return fs.readFileSync(file, 'utf8')
}

function databaseHost(connectionString: string): string {
  try {
    return new URL(connectionString).hostname.replace(/^\[|\]$/g, '')
  } catch {
    const m = connectionString.match(/@([^/:?#]+)/)
    return m?.[1] || ''
  }
}

function databasePort(connectionString: string): string {
  try {
    return new URL(connectionString).port
  } catch {
    const m = connectionString.match(/@[^/?#]*:(\d+)/)
    return m?.[1] || ''
  }
}
