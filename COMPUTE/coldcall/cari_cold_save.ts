import type { Deals } from '../../DATA/cari_deals.ts'
import type { Debrief } from './cari_cold_schema.ts'

/** Map debrief MEDDIC notes onto the first useful criterion of each element. */
const MAP: { note: keyof Debrief['meddic']; criterionId: string }[] = [
  { note: 'metrics', criterionId: 'metrics.outcome' },
  { note: 'economicBuyer', criterionId: 'buyer.named' },
  { note: 'decisionCriteria', criterionId: 'criteria.business' },
  { note: 'decisionProcess', criterionId: 'process.steps' },
  { note: 'identifyPain', criterionId: 'pain.specific' },
  { note: 'champion', criterionId: 'champion.named' },
  { note: 'timeline', criterionId: 'process.event' }
]

function quoteFrom(text: string) {
  const words = text.trim().split(/\s+/).slice(0, 12)
  return words.join(' ')
}

export function saveColdCallDeal(
  deals: Deals,
  input: {
    dealName: string
    meddic: Debrief['meddic']
  }
) {
  const deal = deals.create(input.dealName, 'meddicc')
  for (const { note, criterionId } of MAP) {
    const answer = input.meddic[note]?.trim()
    if (!answer) continue
    const quote = quoteFrom(answer)
    deals.saveTurn(deal.id, {
      criterionId,
      answer: `From cold-call practice: ${answer}`,
      skipped: false,
      followUp: null,
      customerQuestions: [],
      grades: { [criterionId]: 2 },
      quotes: { [criterionId]: quote }
    })
  }
  return deal
}
