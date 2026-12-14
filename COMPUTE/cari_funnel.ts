import { z } from 'zod'

export const dollars = (label: string) => {
  const error = `${label} must be a whole dollar amount from 1 to 1,000,000,000`
  return z.number({ error }).int(error).min(1, error).max(1_000_000_000, error)
}
const percent = 'Win rate must be a whole percent from 1 to 100'

export const FunnelSchema = z.strictObject({
  monthlyQuota: dollars('Monthly quota'),
  dealSize: dollars('Average deal size'),
  winRate: z.number({ error: percent }).int(percent).min(1, percent).max(100, percent)
})

// Round up at each step: you cannot close part of a deal.
export function planFunnel({ monthlyQuota, dealSize, winRate }: z.infer<typeof FunnelSchema>, signed = 0) {
  const quarterQuota = monthlyQuota * 3
  const wins = Math.ceil(Math.max(quarterQuota - signed, 0) / dealSize)
  return { quarterQuota, wins, funnel: Math.ceil((wins * 100) / winRate) }
}
