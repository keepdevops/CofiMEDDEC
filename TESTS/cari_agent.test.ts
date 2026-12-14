import { test } from 'node:test'
import assert from 'node:assert/strict'
import { applyTurn } from '../COMPUTE/cari_agent.ts'
import { DONE_ONLY, criterionById } from '../COMPUTE/cari_frameworks.ts'
import { TurnSchema, AnswerSchema } from '../COMPUTE/cari_schema.ts'
import type { TurnResult } from '../COMPUTE/cari_schema.ts'

const answer = 'Churn is  8% today and Dana Lee confirmed it.'
const result = (grades: TurnResult['grades']): TurnResult => ({ grades, followUp: null, customerQuestions: [] })

test('quotes match across case and spacing', () => {
  const next = applyTurn({}, 'metrics.baseline', answer, result([{ id: 'metrics.baseline', level: 2, quote: 'churn is 8% today' }]))
  assert.equal(next['metrics.baseline'], 2)
})

test('invented and empty quotes drop to 0', () => {
  const next = applyTurn({}, 'metrics.baseline', answer, result([
    { id: 'metrics.baseline', level: 2, quote: 'churn is 2%' },
    { id: 'metrics.target', level: 1, quote: '' }
  ]))
  assert.equal(next['metrics.baseline'], 0)
  assert.equal(next['metrics.target'] ?? 0, 0)
})

test('target may fall, siblings only rise, omitted stay', () => {
  const current = { 'metrics.baseline': 2, 'metrics.target': 2, 'metrics.outcome': 1 } as const
  const next = applyTurn(current, 'metrics.baseline', answer, result([
    { id: 'metrics.baseline', level: 1, quote: 'Churn is' },
    { id: 'metrics.target', level: 0, quote: '' }
  ]))
  assert.deepEqual(next, { 'metrics.baseline': 1, 'metrics.target': 2, 'metrics.outcome': 1 })
})

test('unknown and foreign-element ids are ignored', () => {
  const next = applyTurn({}, 'metrics.baseline', answer, result([
    { id: 'buyer.named', level: 2, quote: 'Dana Lee' },
    { id: 'bogus', level: 2, quote: 'Dana Lee' }
  ]))
  assert.deepEqual(next, {})
})

test('schemas reject bad input', () => {
  assert.equal(TurnSchema.safeParse({ grades: [{ id: 'a', level: 3, quote: '' }], followUp: null, customerQuestions: [] }).success, false)
  assert.equal(AnswerSchema.safeParse({ criterionId: 'metrics.outcome', answer: '   ' }).success, false)
  assert.equal(AnswerSchema.safeParse({ criterionId: 'metrics.outcome', answer: 'x'.repeat(4001) }).success, false)
  assert.equal(AnswerSchema.safeParse({ criterionId: 'bogus', answer: 'hi' }).success, false)
  assert.equal(AnswerSchema.safeParse({ criterionId: 'metrics.outcome', skip: true }).success, true)
})

const grade = (id: string, said: string) =>
  applyTurn({}, id, said, result([{ id, level: 1, quote: said }]))[id]

test('your own plan earns nothing on criteria that need a completed action', () => {
  for (const said of [
    'I plan to email the terms on Friday',
    "We're going to book the meeting",
    "I'll introduce myself to the CFO",
    'We still need to send the questionnaire',
    'Next month we will probably share the draft'
  ]) assert.equal(grade('paper.started', said), 0, said)
})

test('completed actions and customer statements about the future still count', () => {
  assert.equal(grade('process.confirmed', 'Dana confirmed the board will meet on March 10'), 1)
  assert.equal(grade('buyer.met', 'I met Will Chen on Monday'), 1)
  assert.equal(grade('paper.started', 'We sent the terms and their lawyer is planning to reply'), 1)
})

test('plans still count as belief elsewhere', () => {
  assert.equal(grade('paper.steps', 'We will start legal review in March'), 1)
})

test('every done-only id is a real criterion', () => {
  for (const id of DONE_ONLY) assert.ok(criterionById(id), id)
})
