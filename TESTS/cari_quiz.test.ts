import { test } from 'node:test'
import assert from 'node:assert/strict'
import { QuizSchema, checkAnswer, makeProblem } from '../COMPUTE/cari_quiz.ts'
import { FunnelSchema, planFunnel } from '../COMPUTE/cari_funnel.ts'
import { countQualified } from '../COMPUTE/cari_qualify.ts'
import { frameworkById } from '../COMPUTE/cari_frameworks.ts'

// 45,000 a quarter / 20,000 = 2.25, so 3 wins; 3 / 25% = 12. Rounding once would say 9.
const problem = { monthlyQuota: 15_000, dealSize: 20_000, winRate: 25 }

test('marks right, wrong and rounded-once answers', () => {
  const check = (answer: number) => checkAnswer({ ...problem, answer })
  assert.deepEqual(check(12), { correct: true, roundedOnce: false, quarterQuota: 45_000, wins: 3, funnel: 12 })
  assert.equal(check(11).correct, false)
  assert.equal(check(11).roundedOnce, false)
  assert.equal(check(9).correct, false)
  assert.equal(check(9).roundedOnce, true)
  const exact = checkAnswer({ monthlyQuota: 50_000, dealSize: 25_000, winRate: 20, answer: 30 })
  assert.deepEqual([exact.correct, exact.roundedOnce], [true, false])
})

test('rejects blank, fractional and extra input', () => {
  const message = (body: object) => QuizSchema.safeParse(body).error?.issues[0].message
  assert.match(message({ ...problem, answer: null })!, /^Your answer/)
  assert.match(message({ ...problem, answer: 1.5 })!, /^Your answer/)
  assert.ok(message({ ...problem, answer: 12, extra: 1 }))
})

test('generated problems are valid and mix exact with rounded', () => {
  let seed = 7
  const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647
  const kinds = new Set<boolean>()
  for (let i = 0; i < 500; i++) {
    const made = makeProblem(random)
    assert.ok(FunnelSchema.safeParse(made).success)
    kinds.add(planFunnel(made).quarterQuota % made.dealSize === 0)
  }
  assert.equal(kinds.size, 2)
})

test('a deal counts only with customer evidence of both buyer and champion', () => {
  const deals = [
    { 'buyer.named': 2, 'champion.named': 2 },
    { 'buyer.named': 2 },
    { 'buyer.named': 2, 'champion.named': 1 },
    {}
  ] as const
  const framework = frameworkById('meddicc')
  assert.deepEqual(countQualified(deals.map(grades => ({ grades, framework }))), { qualified: 1, total: 4 })
  const bant = { framework: frameworkById('bant'), grades: { 'bant-budget.funds': 2, 'bant-authority.named': 2 } as const }
  assert.deepEqual(countQualified([bant]), { qualified: 1, total: 1 })
  assert.deepEqual(countQualified([]), { qualified: 0, total: 0 })
})
