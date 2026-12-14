import { ELEMENTS, CRITERIA } from '../cari_rubric.ts'
import { PLAYBOOK } from '../cari_playbook.ts'
import { SCENARIOS } from '../cari_scenarios.ts'
import type { Framework } from './cari_define.ts'

export const MEDDICC: Framework = {
  id: 'meddicc',
  name: 'MEDDICC',
  elements: ELEMENTS,
  criteria: CRITERIA,
  playbook: PLAYBOOK,
  scenarios: SCENARIOS,
  doneOnly: ['metrics.confirmed', 'buyer.met', 'process.confirmed', 'paper.started', 'champion.acted'],
  required: ['buyer.named', 'champion.named']
}
