import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ELEMENTS, CRITERIA } from '../COMPUTE/cari_rubric.ts'
import { criteriaOf, criterionById } from '../COMPUTE/cari_frameworks.ts'
import { PLAYBOOK } from '../COMPUTE/cari_playbook.ts'

test('eight elements with four criteria each', () => {
  assert.equal(ELEMENTS.length, 8)
  for (const element of ELEMENTS) assert.equal(criteriaOf(element.id).length, 4)
})

test('32 unique criteria, each with a question and a playbook entry', () => {
  assert.equal(new Set(CRITERIA.map(c => c.id)).size, 32)
  for (const c of CRITERIA) {
    assert.ok(c.question.endsWith('?'))
    assert.ok(PLAYBOOK[c.id].action)
    assert.ok(PLAYBOOK[c.id].ask.endsWith('?'))
  }
})

test('unknown criterion id returns undefined', () => {
  assert.equal(criterionById('nope'), undefined)
})
