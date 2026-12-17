import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { createServer, request } from 'node:http'
import type { Server } from 'node:http'
import { once } from 'node:events'
import { openDb } from '../DATA/cari_db.ts'
import { createDeals } from '../DATA/cari_deals.ts'
import { createHandler } from '../COMPUTE/cari_routes.ts'
import type { Provider } from '../COMPUTE/cari_schema.ts'

let fail = false
let calls = 0
const provider: Provider = {
  name: 'local',
  async grade(input) {
    calls++
    if (fail) throw new Error('model down')
    return {
      grades: [{ id: input.criterionId, level: 1, quote: input.answer }],
      followUp: 'In what unit?',
      customerQuestions: ['Which number moves?']
    }
  },
  async complete() {
    throw new Error('complete not used in deal tests')
  }
}

let server: Server
let port = 0
before(async () => {
  server = createServer(createHandler(createDeals(openDb(':memory:')), provider))
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  port = (server.address() as { port: number }).port
})
after(() => server.close())

function call(method: string, path: string, body?: unknown, headers: Record<string, string> = {}) {
  return new Promise<{ status: number; data: any }>((resolve, reject) => {
    const req = request({ port, method, path, headers: { 'content-type': 'application/json', ...headers } }, res => {
      let text = ''
      res.on('data', chunk => (text += chunk))
      res.on('end', () => resolve({ status: res.statusCode!, data: text.startsWith('{') ? JSON.parse(text) : text }))
    })
    req.on('error', reject)
    req.end(body === undefined ? undefined : JSON.stringify(body))
  })
}

test('create, answer, skip and re-ask', async () => {
  const created = await call('POST', '/api/deals', { name: 'Acme' })
  assert.equal(created.status, 201)
  const base = `/api/deals/${created.data.deal.id}`
  const first = await call('POST', `${base}/answers`, { criterionId: 'metrics.outcome', answer: 'Less churn' })
  assert.equal(first.status, 200)
  assert.equal(first.data.next.question, 'In what unit?')
  assert.equal(first.data.score.elements[0].score, 13)
  assert.equal(first.data.unverified, 0)
  const used = calls
  const skipped = await call('POST', `${base}/answers`, { criterionId: 'metrics.outcome', skip: true })
  assert.equal(calls, used)
  assert.equal(skipped.data.next.criterionId, 'metrics.baseline')
  assert.equal(skipped.data.score.elements[0].score, 13)
  const again = await call('POST', `${base}/reask`, { criterionId: 'metrics.outcome' })
  assert.equal(again.data.next.criterionId, 'metrics.outcome')
})

test('a failed model call saves nothing', async () => {
  const created = await call('POST', '/api/deals', { name: 'Beta' })
  const base = `/api/deals/${created.data.deal.id}`
  fail = true
  const failed = await call('POST', `${base}/answers`, { criterionId: 'metrics.outcome', answer: 'Less churn' })
  fail = false
  assert.equal(failed.status, 502)
  const view = await call('GET', base)
  assert.equal(view.data.next.criterionId, 'metrics.outcome')
  assert.equal(view.data.next.isFollowUp, false)
  assert.equal(view.data.score.total, 0)
})

test('rejects bad and cross-site requests before any model call', async () => {
  const used = calls
  const answer = { criterionId: 'metrics.outcome', answer: 'x' }
  assert.equal((await call('POST', '/api/deals/1/answers', answer, { origin: 'http://evil.test' })).status, 403)
  assert.equal((await call('GET', '/api/deals', undefined, { host: 'evil.test' })).status, 403)
  assert.equal((await call('POST', '/api/deals/1/answers', answer, { 'content-type': 'text/plain' })).status, 415)
  assert.equal((await call('POST', '/api/deals/1/answers', { criterionId: 'metrics.outcome', answer: ' ' })).data.error, 'Enter an answer')
  assert.equal((await call('POST', '/api/deals', { name: 'x'.repeat(70000) })).status, 413)
  assert.equal((await call('GET', '/api/deals/999')).status, 404)
  assert.equal((await call('GET', '/../package.json')).status, 404)
  assert.equal(calls, used)
})

test('funnel maths over HTTP', async () => {
  const good = await call('POST', '/api/funnel', { monthlyQuota: 50000, dealSize: 25000, winRate: 20 })
  assert.equal(good.status, 200)
  assert.equal(good.data.funnel, 30)
  const bad = await call('POST', '/api/funnel', { monthlyQuota: 50000, dealSize: 25000, winRate: 0 })
  assert.equal(bad.status, 400)
  assert.match(bad.data.error, /^Win rate/)
})

test('quiz over HTTP and qualified count', async () => {
  const made = await call('POST', '/api/quiz', {})
  assert.equal(made.status, 200)
  assert.deepEqual(Object.keys(made.data).sort(), ['dealSize', 'monthlyQuota', 'winRate'])
  const checked = await call('POST', '/api/quiz/check', { ...made.data, answer: 0 })
  assert.equal(checked.data.correct, false)
  const blank = await call('POST', '/api/quiz/check', { ...made.data, answer: null })
  assert.equal(blank.status, 400)
  const plan = await call('POST', '/api/funnel', { monthlyQuota: 1000, dealSize: 1000, winRate: 50 })
  assert.equal(plan.data.qualified, 0)
  assert.ok(plan.data.total > 0)
})

test('help over HTTP needs no deal and no model', async () => {
  const used = calls
  const help = await call('GET', '/api/help')
  assert.equal(help.status, 200)
  assert.deepEqual(help.data.frameworks.map((f: any) => [f.id, f.groups.length]), [['meddicc', 8], ['bant', 4], ['champ', 4], ['spiced', 5]])
  assert.equal(calls, used)
})

test('the help module is served', async () => {
  const file = await call('GET', '/cari_help.js')
  assert.equal(file.status, 200)
  assert.match(file.data, /export function initHelp/)
})

test('help wording guards against mistakes a rep could make', async () => {
  assert.match((await call('GET', '/cari_help.js')).data, /not what anyone plans to do/)
  assert.match((await call('GET', '/')).data, /25% is 0\.25/)
})

test('each framework can be answered, skipped and re-asked', async () => {
  for (const [framework, first] of [['bant', 'bant-budget'], ['champ', 'champ-challenges'], ['spiced', 'spiced-situation']]) {
    const created = await call('POST', '/api/deals', { name: framework, framework })
    assert.equal(created.status, 201)
    assert.equal(created.data.deal.framework, framework)
    const criterionId = created.data.next.criterionId
    assert.equal(criterionId.split('.')[0], first)
    const base = `/api/deals/${created.data.deal.id}`
    const answered = await call('POST', `${base}/answers`, { criterionId, answer: 'Some detail' })
    assert.equal(answered.status, 200)
    assert.ok(answered.data.score.total > 0)
    const skipped = await call('POST', `${base}/answers`, { criterionId, skip: true })
    assert.notEqual(skipped.data.next.criterionId, criterionId)
    const again = await call('POST', `${base}/reask`, { criterionId })
    assert.equal(again.data.next.criterionId, criterionId)
  }
})

test('rejects another framework\'s criterion and unknown frameworks', async () => {
  assert.equal((await call('POST', '/api/deals', { name: 'x', framework: 'nope' })).status, 400)
  const created = await call('POST', '/api/deals', { name: 'B', framework: 'bant' })
  const base = `/api/deals/${created.data.deal.id}`
  const used = calls
  assert.equal((await call('POST', `${base}/answers`, { criterionId: 'metrics.outcome', answer: 'x' })).status, 400)
  assert.equal((await call('POST', `${base}/reask`, { criterionId: 'metrics.outcome' })).status, 400)
  assert.equal(calls, used)
})
