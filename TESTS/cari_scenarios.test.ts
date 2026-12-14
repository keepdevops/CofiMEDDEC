import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ELEMENTS, CRITERIA } from '../COMPUTE/cari_rubric.ts'
import { DONE_ONLY } from '../COMPUTE/cari_frameworks.ts'
import { PLAYBOOK } from '../COMPUTE/cari_playbook.ts'
import { SCENARIOS } from '../COMPUTE/cari_scenarios.ts'
import { helpContent } from '../COMPUTE/cari_help.ts'
import { frameworkById } from '../COMPUTE/cari_frameworks.ts'

test('every criterion has a complete script and there are no extras', () => {
  assert.deepEqual(Object.keys(SCENARIOS).sort(), CRITERIA.map(c => c.id).sort())
  for (const s of Object.values(SCENARIOS)) {
    assert.ok(s.situation.trim() && s.listenFor.trim())
    assert.ok(s.dodge.endsWith('?'))
  }
})

test('help content follows the rubric and reuses the playbook question', () => {
  const { groups } = helpContent(frameworkById('meddicc'))
  assert.deepEqual(groups.map(g => g.name), ELEMENTS.map(e => e.name))
  const scripts = groups.flatMap(g => g.scripts)
  assert.equal(scripts.length, 32)
  for (const s of scripts) {
    assert.equal(s.say, PLAYBOOK[s.id].ask)
    assert.notEqual(s.dodge, s.say)
    assert.equal(s.doneOnly, DONE_ONLY.includes(s.id))
  }
})

test('follow-up questions can earn what their script listens for', () => {
  assert.match(SCENARIOS['criteria.written'].dodge, /send/)
  assert.match(SCENARIOS['criteria.influence'].dodge, /our/)
  assert.doesNotMatch(SCENARIOS['paper.started'].dodge, /back/)
})

test('buyer follow-ups do not say "sponsor", which reps also use for the Champion', () => {
  for (const id of ['buyer.met', 'buyer.measure']) assert.doesNotMatch(SCENARIOS[id].dodge, /sponsor/)
})
