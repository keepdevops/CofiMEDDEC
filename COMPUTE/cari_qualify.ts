import type { Grades } from './cari_score.ts'
import type { Framework } from './cari_frameworks.ts'

const PROVEN = 2 // customer evidence, not only your belief

// A deal counts in the funnel only when everything its framework requires is proven.
export function countQualified(deals: { grades: Grades; framework: Framework }[]) {
  const qualified = deals.filter(d => d.framework.required.every(id => d.grades[id] === PROVEN)).length
  return { qualified, total: deals.length }
}
