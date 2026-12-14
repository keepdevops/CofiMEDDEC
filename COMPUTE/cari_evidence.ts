import type { Framework } from './cari_frameworks.ts'
import type { Grades } from './cari_score.ts'

// Every criterion that earned something, with the words that earned it.
export function findEvidence(grades: Grades, quotes: Record<string, string>, framework: Framework) {
  const names = new Map(framework.elements.map(e => [e.id, e.name]))
  return framework.criteria
    .filter(c => (grades[c.id] ?? 0) > 0)
    .map(c => ({ element: names.get(c.element)!, label: c.label, level: grades[c.id], quote: quotes[c.id] ?? '' }))
}
