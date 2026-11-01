import { test } from 'node:test'
import assert from 'node:assert/strict'
import { weightsChanged, nextVersion, isPublicMethod, methodPath } from '../src/lib/methodVersion'
const C = [{ key: 'reach', weight: 30 }, { key: 'depth', weight: 70 }]
test('weightsChanged: only weight or criterion changes count; order and labels do not', () => {
  assert.equal(weightsChanged(C, [{ key: 'depth', weight: '70', label: 'x' }, { key: 'reach', weight: 30 }]), false)
  assert.equal(weightsChanged(C, [{ key: 'reach', weight: 40 }, { key: 'depth', weight: 60 }]), true)
  assert.equal(weightsChanged(C, [{ key: 'reach', weight: 100 }]), true)
  assert.equal(weightsChanged(C, undefined), false, 'criteria not in the update')
})
test('nextVersion bumps the minor number and skips taken versions', () => {
  assert.equal(nextVersion('0.1'), '0.2'); assert.equal(nextVersion('1'), '1.1'); assert.equal(nextVersion('0.1', ['0.2', '0.3']), '0.4')
})
test('drafts are not public; links go to the version page', () => {
  assert.equal(isPublicMethod('draft'), false); assert.equal(isPublicMethod('trial'), true); assert.equal(methodPath('0.1'), '/method/v/0.1')
})
