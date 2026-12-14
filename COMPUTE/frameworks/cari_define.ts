import type { Criterion, Element } from '../cari_rubric.ts'
import type { Play } from '../cari_playbook.ts'
import type { Scenario } from '../cari_scenarios.ts'

export type Framework = {
  id: string
  name: string
  elements: Element[]
  criteria: Criterion[]
  playbook: Record<string, Play>
  scenarios: Record<string, Scenario>
  doneOnly: string[] // records something that happened, so the rep's own plan earns nothing
  required: string[] // the customer must confirm all of these for the funnel to count the deal
}

export type Row = Play & Scenario & { key: string; label: string; question: string; done?: true }
type Group = { id: string; name: string; rows: Row[] }

// Element ids carry the framework prefix so no two frameworks ever share a criterion id.
export function defineFramework(id: string, name: string, required: string[], groups: Group[]): Framework {
  const framework: Framework = {
    id, name, required, criteria: [], playbook: {}, scenarios: {}, doneOnly: [],
    elements: groups.map(g => ({ id: `${id}-${g.id}`, name: g.name, weight: 1 }))
  }
  for (const group of groups) {
    const element = `${id}-${group.id}`
    for (const row of group.rows) {
      const criterionId = `${element}.${row.key}`
      framework.criteria.push({ id: criterionId, element, label: row.label, question: row.question })
      framework.playbook[criterionId] = { action: row.action, ask: row.ask }
      framework.scenarios[criterionId] = { situation: row.situation, listenFor: row.listenFor, dodge: row.dodge }
      if (row.done) framework.doneOnly.push(criterionId)
    }
  }
  return framework
}
