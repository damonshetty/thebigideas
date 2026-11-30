/**
 * Copy research/ideas/*.json into app/ask-corpus so a production build can
 * trace them into the server function. Local `next dev` does not use this
 * copy; it reads ../research/ideas directly.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const appDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const src = path.resolve(appDir, '../research/ideas')
const dest = path.join(appDir, 'ask-corpus')

if (!fs.existsSync(src)) {
  console.error(`copy-ask-corpus: not found: ${src}`)
  process.exit(1)
}

fs.rmSync(dest, { recursive: true, force: true })
fs.mkdirSync(dest, { mode: 0o755 })
const files = fs.readdirSync(src).filter((name) => name.endsWith('.json') && fs.statSync(path.join(src, name)).isFile())
if (!files.length) {
  console.error('copy-ask-corpus: no idea records to copy')
  process.exit(1)
}
for (const name of files) fs.copyFileSync(path.join(src, name), path.join(dest, name))
console.log(`copy-ask-corpus: ${files.length} idea records`)
