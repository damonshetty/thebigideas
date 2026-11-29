#!/usr/bin/env node
/**
 * Local JSON CLI used by the C# MCP server.
 * stdout is one JSON object. Refusals are successful safe results (exit 0).
 * Secrets are never accepted as arguments.
 */
import { ask, getIdea, listIdeas, searchIdeas } from './engine.mjs'
import { MESSAGES } from './guard.mjs'

function arg(name) {
  const i = process.argv.indexOf(`--${name}`)
  if (i < 0 || i + 1 >= process.argv.length) return ''
  return process.argv[i + 1]
}

function safeFailure() {
  return {
    ok: false,
    answered: false,
    refusal: 'verification_failed',
    message: MESSAGES.verification_failed,
    points: [],
    citations: [],
    flags: [],
    provider: 'mock',
    ideas: [],
    found: false,
    idea: null,
  }
}

const cmd = process.argv[2]
try {
  let result
  if (cmd === 'search') result = searchIdeas(arg('query'), { limit: Number(arg('limit')) || 8 })
  else if (cmd === 'get') result = getIdea(arg('slug'))
  else if (cmd === 'list') result = { ok: true, ideas: listIdeas() }
  else if (cmd === 'ask') {
    result = await ask(arg('question'), {
      slug: arg('slug'),
      surface: process.env.ASK_SOURCES_SURFACE || 'cli',
    })
  }
  else {
    process.stderr.write('Usage: node cli.mjs search|get|list|ask [--query] [--slug] [--question] [--limit]\n')
    process.exit(2)
  }
  process.stdout.write(`${JSON.stringify(result)}\n`)
} catch {
  process.stdout.write(`${JSON.stringify(safeFailure())}\n`)
  process.exit(0)
}
