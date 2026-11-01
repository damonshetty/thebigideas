// Scheduled clean-up of idle rate-limit keys (events older than 24 h). Safe to run any time; cron example in README.
import fs from 'node:fs'
import pg from 'pg'
const url = process.env.DATABASE_URL || fs.readFileSync(new URL('../.env', import.meta.url), 'utf8').match(/DATABASE_URL=(.*)/)[1]
const c = new pg.Client({ connectionString: url }); await c.connect()
const r = await c.query("DELETE FROM rate_limit_events WHERE at < now() - interval '24 hours'")
console.log(`prune-ratelimits: removed ${r.rowCount} old events`); await c.end()
