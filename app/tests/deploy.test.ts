import assert from 'node:assert/strict'
import { test } from 'node:test'
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { databasePoolConfig, isTransactionPooler, migrationTargetProblem } from '../src/lib/dbPool'
import { catalogueProblem, catalogueSummary, loadCatalogue } from '../src/lib/deploy/catalogue'
import { mediaStoragePlugins } from '../src/lib/mediaStorage'
import { defaultRecordsDir } from '../src/lib/askSources/passages.mjs'
import { clientIp } from '../src/lib/ratelimit'
import { reindexPlan } from '../scripts/embeddings-reindex.mjs'

const appDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

test('local Postgres keeps a plain pool, including on port 5544', () => {
  for (const url of ['postgresql://tbi@127.0.0.1:5544/thebigideas', 'postgresql://tbi@localhost:5432/thebigideas', '']) {
    const pool = databasePoolConfig({ DATABASE_URL: url, VERCEL: '1' })
    assert.deepEqual(Object.keys(pool), ['connectionString'], url || '(empty)')
    assert.equal(pool.ssl, undefined)
    assert.equal(pool.max, undefined)
  }
})

test('Supabase transaction pooler and Vercel use one SSL connection', () => {
  const pooled = 'postgresql://postgres.example:placeholder@aws-0-eu-west-2.pooler.supabase.com:6543/postgres'
  assert.equal(isTransactionPooler(pooled), true)
  const pool = databasePoolConfig({ DATABASE_URL: pooled })
  assert.equal(pool.max, 1)
  assert.equal(pool.idleTimeoutMillis, 1000)
  assert.equal(pool.allowExitOnIdle, true)
  assert.equal(pool.ssl?.rejectUnauthorized, false)
  const onVercel = databasePoolConfig({ VERCEL: '1', DATABASE_URL: 'postgresql://postgres.example:placeholder@aws-0-eu-west-2.pooler.supabase.com:5432/postgres' })
  assert.equal(onVercel.max, 1)
  const direct = databasePoolConfig({ DATABASE_URL: 'postgresql://postgres:placeholder@db.example.supabase.co:5432/postgres' })
  assert.equal(direct.max, undefined)
  assert.equal(direct.ssl?.rejectUnauthorized, false)
})

test('Azure App Service uses a small SSL pool of five, including the session pooler', () => {
  const session = 'postgresql://postgres.example:placeholder@aws-0-eu-west-2.pooler.supabase.com:5432/postgres'
  const azureSession = databasePoolConfig({ WEBSITE_INSTANCE_ID: 'instance-1', DATABASE_URL: session })
  assert.equal(azureSession.max, 5)
  assert.equal(azureSession.idleTimeoutMillis, 30_000)
  assert.equal(azureSession.ssl?.rejectUnauthorized, false)
  const azureTx = databasePoolConfig({
    WEBSITE_INSTANCE_ID: 'instance-1',
    DATABASE_URL: 'postgresql://postgres.example:placeholder@aws-0-eu-west-2.pooler.supabase.com:6543/postgres',
  })
  assert.equal(azureTx.max, 5)
  // A missing Azure marker still keeps the serverless one-connection pool on 6543.
  assert.equal(
    databasePoolConfig({ DATABASE_URL: 'postgresql://postgres.example:placeholder@aws-0-eu-west-2.pooler.supabase.com:6543/postgres' }).max,
    1,
  )
})

test('a supplied Postgres CA turns certificate verification on', () => {
  const url = 'postgresql://postgres.example:placeholder@aws-0-eu-west-2.pooler.supabase.com:5432/postgres'
  const ca = '-----BEGIN CERTIFICATE-----\nMIIBfake\n-----END CERTIFICATE-----'
  const withCa = databasePoolConfig({ DATABASE_URL: url, DATABASE_SSL_CA: ca, WEBSITE_INSTANCE_ID: 'instance-1' })
  assert.equal(withCa.ssl?.rejectUnauthorized, true)
  assert.equal(withCa.ssl?.ca, ca)
  const without = databasePoolConfig({ DATABASE_URL: url })
  assert.equal(without.ssl?.rejectUnauthorized, false)
  assert.equal(without.ssl?.ca, undefined)
})

test('migrations reject the transaction pooler', () => {
  assert.match(migrationTargetProblem(''), /port 6543/)
  assert.match(migrationTargetProblem('postgresql://postgres.example:placeholder@aws-0-eu-west-2.pooler.supabase.com:6543/postgres'), /port 6543/)
  assert.equal(migrationTargetProblem('postgresql://postgres:placeholder@db.example.supabase.co:5432/postgres'), '')
  assert.equal(migrationTargetProblem('postgresql://postgres.example:placeholder@aws-0-eu-west-2.pooler.supabase.com:5432/postgres'), '')
})

test('storage adapter stays off unless every S3 variable is set', () => {
  assert.deepEqual(mediaStoragePlugins({}), [])
  assert.deepEqual(mediaStoragePlugins({ S3_BUCKET: 'media' }), [])
  const plugins = mediaStoragePlugins({
    S3_BUCKET: 'media',
    S3_ENDPOINT: 'https://example.storage.supabase.co/storage/v1/s3',
    S3_REGION: 'eu-west-2',
    S3_ACCESS_KEY_ID: 'placeholder-key',
    S3_SECRET_ACCESS_KEY: 'placeholder-secret',
  })
  assert.equal(plugins.length, 1)
})

test('the committed catalogue has no secrets, no users and no published ideas yet', () => {
  const file = path.join(appDir, 'deploy/published-content.json')
  const catalogue = loadCatalogue(file)
  assert.equal(catalogueProblem(catalogue), '')
  assert.equal(catalogue.ideas.length, 0)
  assert.equal(catalogue.facts.length, 0)
  assert.ok(catalogue.categories.some((c) => c.slug === 'medicine-and-health' && c.status === 'live'))
  assert.ok(catalogue.methodVersions.some((m) => m.version === '0.1' && m.status === 'trial'))
  const text = fs.readFileSync(file, 'utf8')
  assert.doesNotMatch(text, /postgres(?:ql)?:\/\//i)
  assert.doesNotMatch(text, /@[a-z0-9.-]+\.[a-z]{2,}/i)
  assert.ok(catalogueSummary(catalogue).some((line) => line.includes('published ideas: 0')))
})

test('a secret-shaped catalogue is refused', () => {
  const catalogue = loadCatalogue(path.join(appDir, 'deploy/published-content.json'))
  const dirty = { ...catalogue, note: 'postgresql://postgres:placeholder@db.example.supabase.co:5432/postgres' }
  assert.match(catalogueProblem(dirty), /secret/)
})

test('Ask the sources still finds the research records from the source tree', () => {
  const dir = defaultRecordsDir()
  assert.equal(path.basename(dir), 'ideas')
  assert.ok(fs.existsSync(path.join(dir, 'penicillin.json')))
})

test('Vercel client IP is the first address in x-forwarded-for', () => {
  const env = {}
  assert.equal(clientIp(new Headers({ 'x-forwarded-for': '203.0.113.5, 10.0.0.1' }), 'x-forwarded-for', env), '203.0.113.5')
  assert.equal(clientIp(new Headers({ 'x-real-ip': '203.0.113.5' }), 'x-real-ip', env), '203.0.113.5')
  assert.equal(clientIp(new Headers({ 'x-forwarded-for': '6.6.6.6' }), 'cf-connecting-ip', env), 'unknown')
})

test('Azure App Service rate limits use the rightmost x-forwarded-for hop', () => {
  const azure = { WEBSITE_INSTANCE_ID: 'instance-1' }
  assert.equal(
    clientIp(new Headers({ 'x-forwarded-for': '203.0.113.5, 198.51.100.7' }), 'x-forwarded-for', azure),
    '198.51.100.7',
  )
  assert.equal(
    clientIp(new Headers({ 'x-forwarded-for': '198.51.100.7' }), 'x-forwarded-for', azure),
    '198.51.100.7',
  )
})

test('embedding reindex stays on the local model and refuses the transaction pooler', () => {
  const local = reindexPlan({ DATABASE_URL: 'postgresql://tbi@127.0.0.1:5544/thebigideas' }, ['node', 'embeddings-reindex.mjs'])
  assert.equal(local.error, undefined)
  assert.match(local.connectionString, /:5544\//)
  const otherPort = reindexPlan({ DATABASE_URL: 'postgresql://tbi@127.0.0.1:5432/thebigideas' }, ['node', 'embeddings-reindex.mjs'])
  assert.match(otherPort.error, /5544/)
  const remote = reindexPlan(
    { MIGRATE_DATABASE_URL: 'postgresql://postgres:placeholder@db.example.supabase.co:5432/postgres', EMBEDDINGS_PROVIDER: 'local' },
    ['node', 'embeddings-reindex.mjs', '--allow-remote'],
  )
  assert.equal(remote.error, undefined)
  assert.match(remote.connectionString, /:5432\//)
  const pooler = reindexPlan(
    { MIGRATE_DATABASE_URL: 'postgresql://postgres.example:placeholder@aws-0-eu-west-2.pooler.supabase.com:6543/postgres' },
    ['node', 'embeddings-reindex.mjs', '--allow-remote'],
  )
  assert.match(pooler.error, /6543/)
  const azure = reindexPlan(
    { MIGRATE_DATABASE_URL: 'postgresql://postgres:placeholder@db.example.supabase.co:5432/postgres', EMBEDDINGS_PROVIDER: 'azure', EMBEDDINGS_ALLOW_LIVE: 'true' },
    ['node', 'embeddings-reindex.mjs', '--allow-remote'],
  )
  assert.match(azure.error, /local model/)
})

test('deploy:content dry-run writes nothing and needs no database', () => {
  const r = spawnSync(process.execPath, ['--import', 'tsx', 'scripts/deploy-content.ts', '--dry-run'], { cwd: appDir, encoding: 'utf8' })
  assert.equal(r.status, 0, `${r.stdout}\n${r.stderr}`)
  assert.match(r.stdout, /dry-run/)
  assert.match(r.stdout, /published ideas: 0/)
})

test('the production Dockerfile and slim Bicep do not contain secrets or a live deploy', () => {
  const repo = path.resolve(appDir, '..')
  const dockerfile = fs.readFileSync(path.join(repo, 'app/Dockerfile'), 'utf8')
  const bicep = fs.readFileSync(path.join(repo, 'infra/azure-appservice/main.bicep'), 'utf8')
  const workflow = fs.readFileSync(path.join(repo, '.github/workflows/ghcr-web.yml'), 'utf8')
  const script = fs.readFileSync(path.join(repo, 'infra/azure-appservice/deploy.sh'), 'utf8')
  const dockerignore = fs.readFileSync(path.join(repo, '.dockerignore'), 'utf8')
  // The MCP image is also built from the repo root, so mcp/ and libs/ must stay in the context.
  assert.doesNotMatch(dockerignore, /(?:^|\n)mcp\/?\s*(?:\n|$)/)
  assert.doesNotMatch(dockerignore, /(?:^|\n)libs\/?\s*(?:\n|$)/)
  for (const text of [dockerfile, bicep, workflow, script]) {
    assert.doesNotMatch(text, /postgresql:\/\/[^\s:]+:[^\s@]+@/i)
    assert.doesNotMatch(text, /ghp_[A-Za-z0-9]+/)
    assert.doesNotMatch(text, /AZURE_OPENAI_API_KEY=./)
  }
  assert.match(dockerfile, /onnxruntime|@xenova\/transformers|EMBEDDINGS_CACHE_DIR/)
  assert.match(dockerfile, /node:22-bookworm-slim@sha256:[a-f0-9]{64}/)
  assert.match(dockerfile, /HEALTHCHECK/)
  assert.match(bicep, /sku:[\s\S]*name: 'B1'/)
  assert.match(bicep, /PORTFOLIO_MODE/)
  assert.match(bicep, /x-forwarded-for/)
  assert.match(bicep, /healthCheckPath: '\/robots\.txt'/)
  assert.match(bicep, /basicPublishingCredentialsPolicies/)
  assert.doesNotMatch(bicep, /AZURE_OPENAI_/)
  assert.match(workflow, /workflow_dispatch/)
  assert.match(workflow, /actions\/checkout@[0-9a-f]{40}/)
  assert.match(workflow, /docker\/setup-buildx-action@[0-9a-f]{40}/)
  assert.match(workflow, /docker\/login-action@[0-9a-f]{40}/)
  assert.match(workflow, /docker\/build-push-action@[0-9a-f]{40}/)
  assert.match(workflow, /\^\[A-Za-z0-9\._-\]\{1,128\}\$/)
  assert.doesNotMatch(workflow, /az login|azure\/login|deploy\.sh/)
  assert.match(script, /GITHUB_ACTIONS/)
  assert.match(script, /basicPublishingCredentialsPolicies/)
  assert.match(script, /DATABASE_SSL_CA/)
  const checklist = fs.readFileSync(path.join(repo, 'docs/DEPLOY-CHECKLIST.md'), 'utf8')
  const azureGuide = fs.readFileSync(path.join(repo, 'docs/deploy-azure-appservice.md'), 'utf8')
  assert.match(checklist, /session pooler \(port 5432\)/)
  assert.match(azureGuide, /C:\\Users\\damon\\Documents\\thebigideas-backup/)
  assert.match(azureGuide, /backup-supabase\.sh/)
  assert.match(azureGuide, /\/robots\.txt/)
  assert.match(azureGuide, /\/legal\/privacy-policy/)
})
