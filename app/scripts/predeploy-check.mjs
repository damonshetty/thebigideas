/**
 * Production-shaped build, then checks a running server.
 * No live model, portfolio mode on, weight sliders off, noindex on,
 * and the placeholder secret must not be written into the built files.
 *
 *   npm run predeploy:check
 */
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const appDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const SECRET = 'predeploy-placeholder-not-a-real-secret'
const DATABASE_URL = 'postgresql://predeploy:predeploy-placeholder@127.0.0.1:9/predeploy_unused'
const PORT = '3410'
const failures = []
const fail = (message) => failures.push(message)

const blocked = ['AZURE_OPENAI_API_KEY', 'AZURE_OPENAI_ENDPOINT', 'AZURE_OPENAI_DEPLOYMENT', 'AZURE_OPENAI_EMBEDDINGS_API_KEY', 'AZURE_OPENAI_EMBEDDINGS_ENDPOINT', 'RESEND_API_KEY', 'S3_SECRET_ACCESS_KEY', 'S3_ACCESS_KEY_ID', 'TURNSTILE_SECRET', 'SUPABASE_SERVICE_ROLE_KEY', 'APPLICATIONINSIGHTS_CONNECTION_STRING']
for (const name of blocked) {
  if (process.env[name]) fail(`${name} is set in this shell. The launch build must not see a live secret.`)
}
if (process.env.ASK_SOURCES_ALLOW_LIVE === 'true') fail('ASK_SOURCES_ALLOW_LIVE is true. Portfolio mode stays on the offline path.')
if (String(process.env.ASK_SOURCES_PROVIDER || '').toLowerCase() === 'azure') fail('ASK_SOURCES_PROVIDER=azure. The launch provider is mock.')
if (process.env.EMBEDDINGS_ALLOW_LIVE === 'true') fail('EMBEDDINGS_ALLOW_LIVE is true. Meaning search stays on the local model.')
if (String(process.env.EMBEDDINGS_PROVIDER || '').toLowerCase() === 'azure') fail('EMBEDDINGS_PROVIDER=azure. The launch model is the local one.')
if (failures.length) {
  for (const message of failures) console.error(`predeploy: ${message}`)
  process.exit(1)
}

const env = {}
for (const [key, value] of Object.entries(process.env)) {
  if (/SECRET|PASSWORD|TOKEN|DATABASE|AZURE|RESEND|S3_|TURNSTILE|POSTGRES|SUPABASE/i.test(key)) continue
  env[key] = value
}
delete env.ASK_SOURCES_ALLOW_LIVE
delete env.TBI_WEIGHT_EXPLORER
delete env.ASK_SOURCES_PROVIDER
delete env.EMBEDDINGS_ALLOW_LIVE
delete env.EMBEDDINGS_PROVIDER
delete env.NEXT_PUBLIC_GA_MEASUREMENT_ID
Object.assign(env, {
  NODE_ENV: 'production',
  PORTFOLIO_MODE: 'true',
  NEXT_PUBLIC_SITE_URL: 'https://thebigideas.org',
  ASK_SOURCES_PROVIDER: 'mock',
  EMBEDDINGS_PROVIDER: 'local',
  TBI_CLIENT_IP_HEADER: 'x-forwarded-for',
  PAYLOAD_SECRET: SECRET,
  DATABASE_URL,
})

if (env.PORTFOLIO_MODE !== 'true') fail('PORTFOLIO_MODE was not true')
if (env.TBI_WEIGHT_EXPLORER) fail('TBI_WEIGHT_EXPLORER must stay unset until 5 ideas are confirmed')
if (env.ASK_SOURCES_PROVIDER !== 'mock') fail('Ask the sources must use the mock provider')
if (env.ASK_SOURCES_ALLOW_LIVE) fail('ASK_SOURCES_ALLOW_LIVE must be unset')
if (env.EMBEDDINGS_PROVIDER !== 'local') fail('embeddings must use the local model')
if (env.EMBEDDINGS_ALLOW_LIVE) fail('EMBEDDINGS_ALLOW_LIVE must be unset')
if (env.NEXT_PUBLIC_GA_MEASUREMENT_ID) fail('the preflight build leaves NEXT_PUBLIC_GA_MEASUREMENT_ID empty')
if (env.TBI_CLIENT_IP_HEADER !== 'x-forwarded-for') fail('TBI_CLIENT_IP_HEADER must be x-forwarded-for on Vercel')
if (env.NEXT_PUBLIC_SITE_URL !== 'https://thebigideas.org') fail('NEXT_PUBLIC_SITE_URL must be https://thebigideas.org')

function run(command, args) {
  return new Promise((resolve) => {
    const child = spawn(command, args, { cwd: appDir, env, stdio: 'inherit' })
    child.on('exit', (code) => resolve(code ?? 1))
  })
}

console.log('predeploy: production build (portfolio mode, mock Ask the sources, noindex)')
const buildCode = await run('npm', ['run', 'build'])
if (buildCode !== 0) {
  console.error('predeploy: build failed')
  process.exit(buildCode)
}

function walk(dir, onFile) {
  if (!fs.existsSync(dir)) return
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) walk(full, onFile)
    else onFile(full)
  }
}

function dirBytes(dir) {
  let total = 0
  walk(dir, (file) => { total += fs.statSync(file).size })
  return total
}

const serverBytes = dirBytes(path.join(appDir, '.next', 'server'))
const staticBytes = dirBytes(path.join(appDir, '.next', 'static'))
const limit = 250 * 1024 * 1024
let largestTrace = 0
let largestTraceName = ''
walk(path.join(appDir, '.next', 'server'), (file) => {
  if (!file.endsWith('.nft.json')) return
  let data
  try { data = JSON.parse(fs.readFileSync(file, 'utf8')) } catch { return }
  let total = 0
  for (const rel of data.files || []) {
    const candidate = path.normalize(path.join(path.dirname(file), rel))
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) total += fs.statSync(candidate).size
  }
  if (total > largestTrace) { largestTrace = total; largestTraceName = path.relative(appDir, file) }
})
console.log(`predeploy: .next/server ${(serverBytes / 1024 / 1024).toFixed(1)} MB, largest traced function ${(largestTrace / 1024 / 1024).toFixed(1)} MB (${largestTraceName}), .next/static ${(staticBytes / 1024 / 1024).toFixed(1)} MB`)
console.log('predeploy: Hobby limit is 250 MB uncompressed per function and 300 seconds. This build does not raise the duration.')
if (largestTrace > limit) fail(`largest traced function is over the 250 MB Hobby limit (${largestTrace} bytes)`)

const needles = [SECRET, 'predeploy-placeholder', '127.0.0.1:9', 'openai.azure.com', 'BEGIN PRIVATE KEY', 'service_role']
const leaked = []
for (const root of [path.join(appDir, '.next', 'server'), path.join(appDir, '.next', 'static')]) {
  walk(root, (file) => {
    if (!/\.(js|mjs|css|html)$/.test(file)) return
    const text = fs.readFileSync(file, 'utf8')
    for (const needle of needles) {
      if (text.includes(needle)) leaked.push(`${path.relative(appDir, file)} contains ${needle.slice(0, 24)}`)
    }
  })
}
if (leaked.length) fail(`built files contain a secret or the dummy database URL:\n${leaked.slice(0, 8).join('\n')}`)

let traced = false
let sawStorageSwitch = false
walk(path.join(appDir, '.next', 'server'), (file) => {
  if (!file.endsWith('.js') && !file.endsWith('.nft.json')) return
  const text = fs.readFileSync(file, 'utf8')
  if (text.includes('ask-corpus')) traced = true
  if (text.includes('S3_BUCKET') && text.includes('forcePathStyle')) sawStorageSwitch = true
})
if (!traced) fail('the Ask the sources records were not traced into the server build (ask-corpus)')
if (!sawStorageSwitch) fail('the Supabase Storage adapter was compiled out of the server build')

const robots = fs.readFileSync(path.join(appDir, 'src', 'app', 'robots.ts'), 'utf8')
const nextConfig = fs.readFileSync(path.join(appDir, 'next.config.ts'), 'utf8')
if (!robots.includes("disallow: '/'")) fail('robots.ts no longer disallows everything')
if (!nextConfig.includes('noindex, nofollow, noarchive')) fail('next.config.ts no longer sends X-Robots-Tag')

const server = spawn('npx', ['next', 'start', '-H', '127.0.0.1', '-p', PORT], { cwd: appDir, env, stdio: ['ignore', 'pipe', 'pipe'], detached: true })
let logs = ''
server.stdout.on('data', (chunk) => { logs += chunk })
server.stderr.on('data', (chunk) => { logs += chunk })

async function stop() {
  try { process.kill(-server.pid, 'SIGTERM') } catch { /* already gone */ }
  await new Promise((resolve) => {
    if (server.exitCode != null) return resolve()
    const timer = setTimeout(() => {
      try { process.kill(-server.pid, 'SIGKILL') } catch { /* already gone */ }
      resolve()
    }, 5000)
    server.once('exit', () => { clearTimeout(timer); resolve() })
  })
}

async function fetchPath(pathname) {
  const response = await fetch(`http://127.0.0.1:${PORT}${pathname}`, { redirect: 'manual', signal: AbortSignal.timeout(20000) })
  const body = await response.text()
  return { status: response.status, headers: response.headers, body }
}

try {
  let ready = false
  for (let i = 0; i < 60; i++) {
    if (server.exitCode != null) break
    try {
      const response = await fetch(`http://127.0.0.1:${PORT}/robots.txt`, { signal: AbortSignal.timeout(3000) })
      if (response.ok) { await response.arrayBuffer(); ready = true; break }
    } catch { /* server still booting */ }
    await new Promise((resolve) => setTimeout(resolve, 1000))
  }
  if (!ready) {
    fail('the production server did not answer /robots.txt')
    console.error(logs.slice(-2000))
  } else {
    const robotsTxt = await fetchPath('/robots.txt')
    const ask = await fetchPath('/ask')
    const nobel = 'Who was awarded the 1945 Nobel Prize in Physiology or Medicine for penicillin?'
    const asked = await fetchPath(`/ask?q=${encodeURIComponent(nobel)}&slug=penicillin`)
    const explore = await fetchPath('/method/explore')
    const robotHeader = (response) => (response.headers.get('x-robots-tag') || '').toLowerCase()
    if (!robotsTxt.body.includes('Disallow: /')) fail('robots.txt does not disallow the whole site')
    if (!robotHeader(robotsTxt).includes('noindex')) fail('robots.txt response has no X-Robots-Tag noindex')
    if (!robotHeader(ask).includes('noindex')) fail('/ask response has no X-Robots-Tag noindex')
    if (!ask.body.includes('noindex')) fail('/ask HTML has no noindex')
    if (!ask.body.includes('Portfolio mode')) fail('/ask is not in portfolio mode')
    if (!ask.body.includes('Penicillin')) fail('/ask did not load the offline idea records')
    if (!ask.body.includes('does not call a live model')) fail('/ask does not say it is offline')
    if (ask.body.includes('gtag/js?id=')) fail('/ask loaded the Google tag; the preflight build has no measurement ID')
    if (!asked.body.includes('Offline:')) {
      const plain = asked.body.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 280)
      fail(`the stored Nobel question was not answered on the offline path. Page said: ${plain}`)
    }
    if (asked.body.includes('live model was allowed')) fail('a live model was allowed to answer')
    if (explore.status !== 404) fail(`/method/explore returned ${explore.status}; the weight sliders must stay off`)
    console.log(`predeploy: /ask ${ask.status}, /method/explore ${explore.status}, robots noindex`)
  }
} catch (err) {
  const message = err && err.name === 'TimeoutError' ? 'a page did not answer within 20 seconds' : (err && err.message) || String(err)
  fail(message)
  console.error(logs.slice(-2000))
} finally {
  await stop()
}

if (failures.length) {
  for (const message of failures) console.error(`predeploy: FAIL ${message}`)
  process.exit(1)
}
console.log('predeploy: ok')
