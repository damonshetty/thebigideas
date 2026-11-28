/**
 * Postgres pool settings for local Postgres and for Supabase on Vercel.
 *
 * Local development (127.0.0.1:5544, or any localhost URL) gets only the
 * connection string, which is what the app has always used.
 *
 * On Vercel, or whenever the URL is Supabase's transaction pooler (port 6543),
 * the pool is one connection per warm function, idle connections are dropped
 * quickly, and SSL is required. Supabase's shared transaction pooler does not
 * keep session state. Payload uses node-postgres (`pg`) through Drizzle. `pg`
 * has no `prepare: false` switch (that option belongs to Postgres.js). It sends
 * an unnamed statement per query. Migrations must not use port 6543; they need
 * the direct connection or the session pooler.
 */
export type DatabasePoolConfig = {
  connectionString: string
  max?: number
  idleTimeoutMillis?: number
  allowExitOnIdle?: boolean
  connectionTimeoutMillis?: number
  ssl?: { rejectUnauthorized: boolean }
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
    return 'That URL is the transaction pooler (port 6543). Migrations, pg_dump and pg_restore need a direct connection or the session pooler, both on port 5432. The running site on Vercel is the only place that should use port 6543.'
  }
  return ''
}

export function databasePoolConfig(env: Env = process.env): DatabasePoolConfig {
  const connectionString = readEnv(env, 'DATABASE_URL')
  const pool: DatabasePoolConfig = { connectionString }
  if (isLocalDatabaseUrl(connectionString)) return pool
  // Encrypt the connection. This matches Supabase's sslmode=require: the
  // driver refuses a plaintext fallback and does not verify the server
  // certificate. Verifying it needs the project root certificate from the
  // Supabase dashboard, which is not stored in git.
  pool.ssl = { rejectUnauthorized: false }
  pool.connectionTimeoutMillis = 10_000
  if (readEnv(env, 'VERCEL') === '1' || isTransactionPooler(connectionString)) {
    pool.max = 1
    pool.idleTimeoutMillis = 1_000
    pool.allowExitOnIdle = true
  }
  return pool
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
