import { test } from 'node:test'
import assert from 'node:assert/strict'
import { openDb } from '../DATA/cari_db.ts'
import { createDeals } from '../DATA/cari_deals.ts'

test('deal round trip, turn save and re-ask', () => {
  const deals = createDeals(openDb(':memory:'))
  const { id } = deals.create('Acme')
  assert.deepEqual(deals.list().map(d => d.name), ['Acme'])
  assert.equal(deals.get(999), undefined)
  deals.saveTurn(id, {
    criterionId: 'champion.win', answer: 'Promotion', skipped: false,
    followUp: 'Which role?', customerQuestions: ['What changes for you?'],
    grades: { 'champion.win': 1 }, quotes: { 'champion.win': 'Promotion' }
  })
  const state = deals.state(id)
  assert.equal(state.grades['champion.win'], 1)
  assert.equal(state.attempts['champion.win'], 1)
  assert.equal(state.followUps['champion.win'], 'Which role?')
  assert.deepEqual(state.tailored.champion, ['What changes for you?'])
  deals.reask(id, 'champion.win')
  const after = deals.state(id)
  assert.equal(after.attempts['champion.win'], undefined)
  assert.equal(after.followUps['champion.win'], undefined)
  assert.equal(after.grades['champion.win'], 1)
})
