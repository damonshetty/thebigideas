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
import { methodDiff } from '../src/lib/methodVersion'
test('methodDiff lists re-weighted, added and removed criteria', () => {
  assert.deepEqual(methodDiff([{ key: 'a', weight: 50 }, { key: 'b', weight: 50 }], [{ key: 'a', weight: 60, label: 'A' }, { key: 'c', weight: 40 }]),
    [{ key: 'a', label: 'A', from: 50, to: 60 }, { key: 'c', label: 'c', from: null, to: 40 }, { key: 'b', label: 'b', from: 50, to: null }])
  assert.deepEqual(methodDiff([{ key: 'a', weight: 100 }], [{ key: 'a', weight: '100' }]), [])
})
