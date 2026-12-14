import { criteriaOf } from './cari_frameworks.ts'
import type { Framework } from './cari_frameworks.ts'

export type Level = 0 | 1 | 2
export type Grades = Record<string, Level>
export type Status = 'red' | 'amber' | 'green'

export const statusOf = (score: number): Status => (score < 40 ? 'red' : score < 75 ? 'amber' : 'green')

export function scoreDeal(grades: Grades, framework: Framework) {
  const elements = framework.elements.map(element => {
    const criteria = criteriaOf(element.id)
    const earned = criteria.reduce((sum, c) => sum + (grades[c.id] ?? 0), 0)
    const score = Math.round((earned / (criteria.length * 2)) * 100)
    return { id: element.id, name: element.name, weight: element.weight, score, status: statusOf(score) }
  })
  const weight = elements.reduce((sum, e) => sum + e.weight, 0)
  const total = Math.round(elements.reduce((sum, e) => sum + e.score * e.weight, 0) / weight)
  return { total, status: statusOf(total), elements }
}
