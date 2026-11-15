import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { howItWorks, latestDate, NO_ADS } from '../src/lib/howItWorks'
import { changes, validChanges } from '../src/lib/changes'
const m = { version: '0.1', status: 'trial' }
const base = { method: m, confirmedFacts: 0, dates: [], minBallots: 5, votingOff: false }
test('how box: empty states say so, never a made-up number', () => {
  const h = howItWorks({ ...base, kind: 'score' })
  assert.equal(h.facts, 'No confirmed facts on this list yet.')
  assert.match(h.updated, /^Not updated yet/)
  assert.equal(h.ballots, null) // the Score never shows ballots
  assert.equal(h.ads, NO_ADS)
  assert.equal(howItWorks({ ...base, kind: 'score', method: null }).method, null)
})
test('how box: values come from the inputs', () => {
  const h = howItWorks({ ...base, kind: 'score', confirmedFacts: 12, dates: ['2026-11-01T01:24:05Z', null, '2026-10-31T20:00:00Z'] })
  assert.equal(h.facts, '12 confirmed, sourced facts on this list.')
  assert.match(h.updated, /^Last updated 1 November 2026 /)
  assert.equal(howItWorks({ ...base, kind: 'idea', confirmedFacts: 1 }).facts, '1 confirmed, sourced fact on this idea.')
  assert.equal(latestDate([null, undefined, 'nonsense']), null)
})
test('how box: ballots, the below-5 rule and portfolio mode', () => {
  assert.match(howItWorks({ ...base, kind: 'idea', ballots: 3 }).ballots!, /^3 ballots on this idea\. An idea’s People’s rank shows once it has 5 ballots\.$/)
  assert.equal(howItWorks({ ...base, kind: 'idea', ballots: 7 }).ballots, '7 ballots on this idea.')
  assert.match(howItWorks({ ...base, kind: 'peoples', ballots: 0 }).ballots!, /^0 ballots on this list\. An idea’s People’s rank shows once it has 5 ballots/)
  assert.match(howItWorks({ ...base, kind: 'peoples', ballots: 0, votingOff: true }).ballots!, /Voting is turned off in portfolio mode\.$/)
  assert.match(howItWorks({ ...base, kind: 'idea', scored: false }).methodLead, /^Not scored yet/)
  assert.equal(howItWorks({ ...base, kind: 'idea', scored: true }).methodLead, 'Scored with')
})
test('change log: valid, newest first, and every date matches its commits in git (UK time)', () => {
  assert.deepEqual(validChanges(changes), [])
  assert.ok(validChanges([{ date: '2026-11-01', kind: 'site', title: 'a', text: 'b', commits: ['abc1234'] }, { date: '2026-11-05', kind: 'site', title: 'a', text: 'b', commits: ['abc1234'] }]).length)
  assert.ok(validChanges([{ date: '2026-11-01', kind: 'site', title: 'a', text: 'b', commits: [] }]).length)
  for (const c of changes) for (const h of c.commits) {
    const d = execFileSync('git', ['log', '-1', '--format=%ad', '--date=format-local:%Y-%m-%d', h], { env: { ...process.env, TZ: 'Europe/London' } }).toString().trim()
    assert.equal(d, c.date, `${c.title}: commit ${h} is dated ${d}`)
  }
  assert.ok(changes.some((c) => c.kind === 'method' && c.method === '0.1'))
})
