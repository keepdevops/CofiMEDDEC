import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { openDb } from '../DATA/cari_db.ts'
import { createDeals } from '../DATA/cari_deals.ts'
import { createHandler } from '../COMPUTE/cari_routes.ts'
import type { Provider, TurnResult } from '../COMPUTE/cari_schema.ts'

// Each stored quote must be the words that earned the stored level.
test('a stored quote survives later answers and matches its grade', async t => {
  let grades: TurnResult['grades'] = []
  const provider: Provider = {
    name: 'local',
    grade: async () => ({ grades, followUp: null, customerQuestions: [] }),
    complete: async () => ''
  }
  const db = openDb(':memory:')
  const server = createServer(createHandler(createDeals(db), provider))
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => server.close()) // runs even when an assertion fails
  const base = `http://127.0.0.1:${(server.address() as { port: number }).port}/api/deals`
  const post = async (url: string, body: object) => {
    const res = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
    assert.ok(res.ok, `${res.status} ${url}`)
    return res.json() as Promise<any>
  }
  const stored = () => Object.fromEntries(
    db.prepare('SELECT criterion_id, level, quote FROM cari_grades').all().map(r => [r.criterion_id, [r.level, r.quote]])
  )
  const answers = `${base}/${(await post(base, { name: 'Acme' })).deal.id}/answers`
  const say = (criterionId: string, answer: string, given: TurnResult['grades']) => {
    grades = given
    return post(answers, { criterionId, answer })
  }

  await say('metrics.outcome', 'Dana wants less churn', [{ id: 'metrics.outcome', level: 2, quote: 'Dana wants less churn' }])
  // A later answer on the same element repeats the old criterion with a weaker grade.
  await say('metrics.baseline', 'I guess churn is 8%', [
    { id: 'metrics.baseline', level: 1, quote: 'churn is 8%' },
    { id: 'metrics.outcome', level: 1, quote: 'I guess' }
  ])
  await say('buyer.named', 'Will Chen signs', [{ id: 'buyer.named', level: 2, quote: 'Will Chen signs' }])
  await post(answers, { criterionId: 'buyer.budget', skip: true })
  assert.deepEqual(stored(), {
    'metrics.outcome': [2, 'Dana wants less churn'],
    'metrics.baseline': [1, 'churn is 8%'],
    'buyer.named': [2, 'Will Chen signs']
  })

  // Asking a criterion again may lower it, and the old quote must go with the old level.
  await say('metrics.outcome', 'No idea now', [{ id: 'metrics.outcome', level: 0, quote: '' }])
  assert.deepEqual(stored()['metrics.outcome'], [0, ''])
})

test('the deal view lists each graded criterion with its quote, in rubric order', async t => {
  const answer = 'Will Chen signs, and I guess churn is 8%'
  const provider: Provider = {
    name: 'local',
    grade: async input => ({
      grades: input.elementId === 'metrics'
        ? [{ id: 'metrics.baseline', level: 1, quote: 'churn is 8%' }, { id: 'metrics.target', level: 0, quote: '' }]
        : [{ id: 'buyer.named', level: 2, quote: 'Will Chen signs' }],
      followUp: null,
      customerQuestions: []
    }),
    complete: async () => ''
  }
  const server = createServer(createHandler(createDeals(openDb(':memory:')), provider))
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => server.close())
  const base = `http://127.0.0.1:${(server.address() as { port: number }).port}/api/deals`
  const post = async (url: string, body: object) =>
    (await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })).json() as Promise<any>

  const created = await post(base, { name: 'Acme' })
  assert.deepEqual(created.evidence, [])
  const answers = `${base}/${created.deal.id}/answers`
  await post(answers, { criterionId: 'buyer.named', answer })
  const view = await post(answers, { criterionId: 'metrics.baseline', answer })
  assert.deepEqual(view.evidence, [
    { element: 'Metrics', label: 'Baseline today', level: 1, quote: 'churn is 8%' },
    { element: 'Economic Buyer', label: 'Named', level: 2, quote: 'Will Chen signs' }
  ])
})
