import { test } from 'node:test'
import assert from 'node:assert/strict'
import { CRITERIA } from '../COMPUTE/cari_rubric.ts'
import { criteriaOf, frameworkById } from '../COMPUTE/cari_frameworks.ts'
import { scoreDeal, statusOf } from '../COMPUTE/cari_score.ts'
import { findGaps } from '../COMPUTE/cari_gaps.ts'
import { nextQuestion } from '../COMPUTE/cari_interview.ts'
import type { Grades } from '../COMPUTE/cari_score.ts'

const all = (level: 0 | 1 | 2): Grades => Object.fromEntries(CRITERIA.map(c => [c.id, level]))
const meddicc = frameworkById('meddicc')
const empty = { grades: {}, attempts: {}, followUps: {} }

test('scores 0, 50 and 100', () => {
  assert.equal(scoreDeal({}, meddicc).total, 0)
  assert.equal(scoreDeal(all(1), meddicc).total, 50)
  assert.equal(scoreDeal(all(2), meddicc).total, 100)
  assert.equal(scoreDeal(all(2), meddicc).elements.length, 8)
})

test('status edges', () => {
  assert.deepEqual([39, 40, 74, 75].map(statusOf), ['red', 'amber', 'amber', 'green'])
})

test('gaps list weakest element first and skip proven criteria', () => {
  const grades = all(2)
  grades['champion.win'] = 1
  for (const c of criteriaOf('buyer')) grades[c.id] = 0
  const gaps = findGaps(grades, { champion: ['Who wins here?'] }, meddicc)
  assert.equal(gaps.length, 5)
  assert.equal(gaps[0].elementId, 'buyer')
  assert.equal(gaps[4].criterionId, 'champion.win')
  assert.deepEqual(gaps[4].tailored, ['Who wins here?'])
})

test('paper process follows decision process', () => {
  const done = ['metrics', 'buyer', 'criteria', 'process'].flatMap(criteriaOf)
  const grades: Grades = Object.fromEntries(done.map(c => [c.id, 2]))
  assert.equal(nextQuestion({ ...empty, grades }, meddicc)?.elementId, 'paper')
})

test('interview skips proven, allows one follow-up, then ends', () => {
  assert.equal(nextQuestion(empty, meddicc)?.criterionId, 'metrics.outcome')
  assert.equal(nextQuestion({ ...empty, grades: { 'metrics.outcome': 2 } }, meddicc)?.criterionId, 'metrics.baseline')
  const followed = nextQuestion({ grades: {}, attempts: { 'metrics.outcome': 1 }, followUps: { 'metrics.outcome': 'In what unit?' } }, meddicc)
  assert.equal(followed?.question, 'In what unit?')
  assert.equal(followed?.isFollowUp, true)
  const twice = nextQuestion({ grades: {}, attempts: { 'metrics.outcome': 2 }, followUps: { 'metrics.outcome': 'Again?' } }, meddicc)
  assert.equal(twice?.criterionId, 'metrics.baseline')
  assert.equal(nextQuestion({ ...empty, grades: all(2) }, meddicc), null)
})
