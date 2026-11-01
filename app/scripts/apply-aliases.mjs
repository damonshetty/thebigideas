// Adds search aliases from content/aliases.json to matching ideas (by slug). Idempotent; never removes; local DB only.
import fs from 'node:fs'; import pg from 'pg'
const url = process.env.DATABASE_URL || fs.readFileSync(new URL('../.env', import.meta.url), 'utf8').match(/^DATABASE_URL=(.*)$/m)?.[1]
if (!/@(127\.0\.0\.1|localhost):5544\//.test(url || '') && !process.argv.includes('--allow-remote')) { console.error('refusing: not the local :5544 DB'); process.exit(1) }
const map = JSON.parse(fs.readFileSync(new URL('../content/aliases.json', import.meta.url), 'utf8'))
const db = new pg.Client({ connectionString: url }); await db.connect()
let added = 0, missing = []
for (const [slug, names] of Object.entries(map)) { if (slug.startsWith('_')) continue
  const id = (await db.query('select id from ideas where slug=$1', [slug])).rows[0]?.id; if (!id) { missing.push(slug); continue }
  const have = new Set((await db.query('select lower(name) n from ideas_aliases where _parent_id=$1', [id])).rows.map((r) => r.n))
  let order = (await db.query('select coalesce(max(_order),0) m from ideas_aliases where _parent_id=$1', [id])).rows[0].m
  for (const n of names) if (!have.has(n.toLowerCase())) { await db.query('insert into ideas_aliases (_order,_parent_id,id,name) values ($1,$2,$3,$4)', [++order, id, `alias-${id}-${order}`, n]); added++ } }
await db.end(); console.log(`aliases: ${added} added${missing.length ? `; no idea for: ${missing.join(', ')}` : ''}`)
