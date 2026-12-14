import { criteriaOf } from './cari_frameworks.ts'
import type { Framework } from './cari_frameworks.ts'

export function helpContent(framework: Framework) {
  return {
    id: framework.id,
    name: framework.name,
    groups: framework.elements.map(element => ({
      name: element.name,
      scripts: criteriaOf(element.id).map(({ id, label }) => ({
        id,
        label,
        say: framework.playbook[id].ask,
        ...framework.scenarios[id],
        doneOnly: framework.doneOnly.includes(id)
      }))
    }))
  }
}
