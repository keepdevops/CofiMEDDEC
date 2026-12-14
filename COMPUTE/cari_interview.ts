import type { Framework } from './cari_frameworks.ts'
import type { Criterion } from './cari_rubric.ts'
import type { Grades } from './cari_score.ts'

export type InterviewState = {
  grades: Grades
  attempts: Record<string, number>
  followUps: Record<string, string>
}

export function questionFor(criterion: Criterion, state: InterviewState) {
  const followUp = state.attempts[criterion.id] === 1 ? state.followUps[criterion.id] : undefined
  return {
    criterionId: criterion.id,
    elementId: criterion.element,
    label: criterion.label,
    question: followUp ?? criterion.question,
    isFollowUp: Boolean(followUp)
  }
}

export function nextQuestion(state: InterviewState, framework: Framework) {
  const criterion = framework.criteria.find(c => {
    if (state.grades[c.id] === 2) return false
    const attempts = state.attempts[c.id] ?? 0
    return attempts === 0 || (attempts === 1 && Boolean(state.followUps[c.id]))
  })
  return criterion ? questionFor(criterion, state) : null
}
