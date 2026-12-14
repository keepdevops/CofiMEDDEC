import { criteriaOf, criterionById, DONE_ONLY } from './cari_frameworks.ts'
import { logger } from './cari_log.ts'
import type { Grades, Level } from './cari_score.ts'
import type { TurnResult } from './cari_schema.ts'

const normalize = (text: string) => text.toLowerCase().replace(/\s+/g, ' ').trim()

export function quoteFound(quote: string, answer: string) {
  const needle = normalize(quote)
  return needle.length >= 2 && normalize(answer).includes(needle)
}

// First person only: a customer's "we will", reported by the rep, can be real evidence.
const OWN_PLAN =
  /\b(i|we)(['’]ll| will|( am| are|['’]m|['’]re)? (still )?(plan|planning|going|intend|intending|hope|hoping|need|want) to)\b/i

export const isOwnPlan = (id: string, quote: string) => DONE_ONLY.includes(id) && OWN_PLAN.test(quote)

export function applyTurn(current: Grades, targetId: string, answer: string, result: TurnResult): Grades {
  const target = criterionById(targetId)
  if (!target) throw new Error(`Unknown criterion ${targetId}`)
  const next: Grades = { ...current }
  for (const criterion of criteriaOf(target.element)) {
    const grade = result.grades.find(g => g.id === criterion.id)
    if (!grade) continue
    let level: Level = grade.level
    if (level > 0 && !quoteFound(grade.quote, answer)) {
      logger.error('Rejected a grade whose quote is not in the answer', criterion.id)
      level = 0
    } else if (level > 0 && isOwnPlan(criterion.id, grade.quote)) {
      logger.info('Rejected a grade that rests on a plan', criterion.id)
      level = 0
    }
    const previous = current[criterion.id]
    if (criterion.id === targetId) next[criterion.id] = level
    else if (level > (previous ?? 0)) next[criterion.id] = level
  }
  return next
}

// Only what this answer set is saved, so earlier quotes stay with the grades they earned.
export function turnChanges(current: Grades, targetId: string, answer: string, result: TurnResult) {
  const next = applyTurn(current, targetId, answer, result)
  const grades: Grades = {}
  const quotes: Record<string, string> = {}
  for (const { id } of criteriaOf(criterionById(targetId)!.element)) {
    const grade = result.grades.find(g => g.id === id)
    if (!grade || !(id === targetId || (next[id] ?? 0) > (current[id] ?? 0))) continue
    grades[id] = next[id]
    quotes[id] = next[id] > 0 ? grade.quote : ''
  }
  return { grades, quotes }
}
