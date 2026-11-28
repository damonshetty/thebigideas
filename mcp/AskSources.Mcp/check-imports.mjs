#!/usr/bin/env node
/**
 * Fail the MCP image build when cli.mjs or engine.mjs imports a local file
 * that is not in the image. Prints every missing path.
 */
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const root = path.resolve(process.argv[2] || 'app/src/lib/askSources')
const seen = new Set()
const missing = []

function walk(file) {
  if (seen.has(file)) return
  seen.add(file)
  if (!fs.existsSync(file)) {
    missing.push(file)
    return
  }
  const text = fs.readFileSync(file, 'utf8')
  for (const match of text.matchAll(/from\s+['"](\.[^'"]+)['"]/g)) {
    let spec = match[1]
    if (!path.extname(spec)) spec += '.mjs'
    walk(path.resolve(path.dirname(file), spec))
  }
}

for (const name of ['cli.mjs', 'engine.mjs']) walk(path.join(root, name))

if (missing.length) {
  console.error('MCP image is missing askSources modules:')
  for (const file of missing) console.error(`  ${path.relative(root, file)}`)
  process.exit(1)
}

await import(pathToFileURL(path.join(root, 'engine.mjs')).href)
console.log(`askSources imports ok (${seen.size} files)`)
