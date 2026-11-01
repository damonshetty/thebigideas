import assert from 'node:assert/strict'
import { test } from 'node:test'
import { commentMode, isMinor } from '../src/lib/moderation.ts'
import { siteConfig } from '../src/lib/siteConfig.ts'
test('minimum age is 13', () => assert.equal(siteConfig.minAge, 13))
test('under-18s: every comment pre-moderated', () => {
  assert.equal(commentMode({ ageBand: '13-17' }, 0), 'pre')
  assert.equal(commentMode({ ageBand: '13-17' }, 50), 'pre')
})
test('adults: first N pre, then post', () => {
  assert.equal(commentMode({ ageBand: '18+' }, 0), 'pre')
  assert.equal(commentMode({ ageBand: '18+' }, siteConfig.preModerateFirstComments), 'post')
})
test('unknown age band treated as a minor', () => { assert.equal(isMinor({}), true); assert.equal(commentMode({}, 99), 'pre') })
test('staff post directly', () => assert.equal(commentMode({ ageBand: '13-17' }, 0, true), 'post'))
