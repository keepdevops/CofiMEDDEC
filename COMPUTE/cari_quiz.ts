import { z } from 'zod'
import { FunnelSchema, planFunnel } from './cari_funnel.ts'

const whole = 'Your answer must be a whole number of deals'
export const QuizSchema = FunnelSchema.extend({
  answer: z.number({ error: whole }).int(whole).min(0, whole).max(1_000_000_000, whole)
})

// Round numbers, so each problem can be worked by hand.
const QUOTAS = [10_000, 15_000, 20_000, 25_000, 40_000, 50_000]
const SIZES = [5_000, 10_000, 20_000, 25_000, 50_000]
const RATES = [10, 20, 25, 30, 40, 50]

export function makeProblem(random: () => number = Math.random) {
  const pick = (values: number[]) => values[Math.floor(random() * values.length)]
  return { monthlyQuota: pick(QUOTAS), dealSize: pick(SIZES), winRate: pick(RATES) }
}

export function checkAnswer({ answer, ...problem }: z.infer<typeof QuizSchema>) {
  const plan = planFunnel(problem)
  const correct = answer === plan.funnel
  // The common slip: rounding only at the end.
  const once = Math.ceil((plan.quarterQuota * 100) / (problem.dealSize * problem.winRate))
  return { correct, roundedOnce: !correct && answer === once, ...plan }
}
