// The only place that knows every framework. Ids are unique, so lookups need no framework.
import { MEDDICC } from './frameworks/cari_meddicc.ts'
import { BANT } from './frameworks/cari_bant.ts'
import { CHAMP } from './frameworks/cari_champ.ts'
import { SPICED } from './frameworks/cari_spiced.ts'
import type { Framework } from './frameworks/cari_define.ts'

export type { Framework }
export const FRAMEWORKS: Framework[] = [MEDDICC, BANT, CHAMP, SPICED]

const criteria = FRAMEWORKS.flatMap(f => f.criteria)
export const DONE_ONLY = FRAMEWORKS.flatMap(f => f.doneOnly)
export const criterionById = (id: string) => criteria.find(c => c.id === id)
export const criteriaOf = (element: string) => criteria.filter(c => c.element === element)

export function frameworkById(id: string): Framework {
  const framework = FRAMEWORKS.find(f => f.id === id)
  if (!framework) throw new Error(`Unknown framework ${id}`)
  return framework
}

export function frameworkOfElement(elementId: string): Framework {
  const framework = FRAMEWORKS.find(f => f.elements.some(e => e.id === elementId))
  if (!framework) throw new Error(`Unknown element ${elementId}`)
  return framework
}
