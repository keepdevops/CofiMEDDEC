import { scoreDeal } from './cari_score.ts'
import type { Grades } from './cari_score.ts'
import type { Framework } from './cari_frameworks.ts'

export function findGaps(grades: Grades, tailored: Record<string, string[]>, framework: Framework) {
  const scores = new Map(scoreDeal(grades, framework).elements.map(e => [e.id, e]))
  return framework.criteria.filter(c => (grades[c.id] ?? 0) < 2)
    .map(c => ({
      criterionId: c.id,
      elementId: c.element,
      element: scores.get(c.element)!.name,
      label: c.label,
      level: grades[c.id] ?? 0,
      action: framework.playbook[c.id].action,
      ask: framework.playbook[c.id].ask,
      tailored: tailored[c.element] ?? []
    }))
    .sort((a, b) => scores.get(a.elementId)!.score - scores.get(b.elementId)!.score || a.level - b.level)
}
