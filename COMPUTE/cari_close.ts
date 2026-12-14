import { z } from 'zod'
import { dollars } from './cari_funnel.ts'

export const CloseSchema = z.strictObject({ amount: dollars('Deal value') })

export type Closed = { dealId: number; amount: number; closedAt: string }

// Dates are this computer's local calendar date, as YYYY-MM-DD, so they compare as text.
export const localDate = (date: Date) =>
  [date.getFullYear(), date.getMonth() + 1, date.getDate()].map(n => String(n).padStart(2, '0')).join('-')

export function signedInQuarter(rows: Closed[], now: Date) {
  const first = Math.floor(now.getMonth() / 3) * 3
  const start = localDate(new Date(now.getFullYear(), first, 1))
  const end = localDate(new Date(now.getFullYear(), first + 3, 1))
  return rows.filter(r => r.closedAt >= start && r.closedAt < end).reduce((sum, r) => sum + r.amount, 0)
}
