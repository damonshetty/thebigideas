/**
 * Apply Payload migrations and the sanitised catalogue to a target database.
 *
 *   npm run deploy:content -- --dry-run
 *   MIGRATE_DATABASE_URL='postgresql://…' PAYLOAD_SECRET='…' npm run deploy:content
 *
 * The target must be a direct connection or the session pooler (port 5432).
 * Do not use the transaction pooler (port 6543). On Azure App Service the
 * running site also uses port 5432 (the session pooler). Port 6543 is only
 * for a Vercel serverless site.
 * Dry-run reads the export file and writes nothing. It does not connect.
 */
import { spawnSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { catalogueSummary, loadCatalogue } from '../src/lib/deploy/catalogue'
import { migrationTargetProblem } from '../src/lib/dbPool'

const appDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

function arg(name: string): string {
  const i = process.argv.indexOf(name)
  return i >= 0 ? process.argv[i + 1] || '' : ''
}

const dryRun = process.argv.includes('--dry-run')
const file = path.resolve(appDir, arg('--file') || 'deploy/published-content.json')
const catalogue = loadCatalogue(file)

if (dryRun) {
  console.log('dry-run: no database connection, no migration, no writes')
  console.log(`file: ${path.relative(appDir, file)}`)
  for (const line of catalogueSummary(catalogue)) console.log(line)
  console.log(catalogue.note)
  process.exit(0)
}

const databaseUrl = arg('--database-url') || process.env.MIGRATE_DATABASE_URL || ''
const problem = migrationTargetProblem(databaseUrl)
if (problem) {
  console.error(problem)
  process.exit(1)
}
const secret = process.env.PAYLOAD_SECRET || ''
if (secret.length < 16 || /your_secret_here|predeploy-placeholder|change-me/i.test(secret)) {
  console.error('Set PAYLOAD_SECRET in the environment to the same long random value you will put in Azure (or Vercel). Do not commit it.')
  process.exit(1)
}

process.env.DATABASE_URL = databaseUrl
const payloadBin = path.join(appDir, 'node_modules', '.bin', 'payload')
const migrated = spawnSync(payloadBin, ['migrate'], { cwd: appDir, stdio: 'inherit', env: process.env })
if (migrated.status !== 0) process.exit(migrated.status || 1)

const { applyCatalogue } = await import('./deploy-content-apply')
const counts = await applyCatalogue(catalogue)
console.log(`loaded: ${counts.methods} method versions, ${counts.categories} categories, ${counts.ideas} ideas, ${counts.facts} facts`)
process.exit(0)
