import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { createServer, request } from 'node:http'
import type { Server } from 'node:http'
import { once } from 'node:events'
import { openDb } from '../DATA/cari_db.ts'
import { createDeals } from '../DATA/cari_deals.ts'
import { createHandler } from '../COMPUTE/cari_routes.ts'
import { COLD_SCENARIOS } from '../COMPUTE/coldcall/cari_cold_scenarios.ts'
import { prospectSystemPrompt } from '../COMPUTE/coldcall/cari_cold_prompt.ts'
import { saveColdCallDeal } from '../COMPUTE/coldcall/cari_cold_save.ts'
import type { Provider } from '../COMPUTE/cari_schema.ts'

let scripted: string[] = []
let completes = 0

const provider: Provider = {
  name: 'local',
  async grade() {
    throw new Error('grade not used')
  },
  async complete() {
    completes++
    const next = scripted.shift()
    if (!next) throw new Error('model down')
    return next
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

function call(method: string, path: string, body?: unknown) {
  return new Promise<{ status: number; data: any }>((resolve, reject) => {
    const req = request({ port, method, path, headers: { 'content-type': 'application/json' } }, res => {
      let text = ''
      res.on('data', chunk => (text += chunk))
      res.on('end', () => resolve({ status: res.statusCode!, data: text.startsWith('{') ? JSON.parse(text) : text }))
    })
    req.on('error', reject)
    req.end(body === undefined ? undefined : JSON.stringify(body))
  })
}

test('scenarios are data-driven with multi-persona casts', () => {
  assert.equal(COLD_SCENARIOS.length, 9)
  const northstar = COLD_SCENARIOS.find(s => s.id === 'swoogo-northstar')!
  assert.equal(northstar.stub, undefined)
  assert.deepEqual(
    northstar.characters.map(c => c.id),
    ['gatekeeper', 'dana', 'priya', 'marcus']
  )
  assert.match(northstar.facts.pain, /duplicate/)
  assert.match(northstar.facts.marcus, /February/)
  for (const scenario of COLD_SCENARIOS) {
    const roles = new Set(scenario.characters.map(c => c.meddicRole))
    assert.ok(roles.has('gatekeeper'), scenario.id)
    assert.ok(
      [...roles].some(r => r === 'champion' || r === 'user' || r === 'evaluator'),
      scenario.id
    )
    assert.ok(roles.has('economic_buyer'), scenario.id)
    assert.ok(scenario.characters.every(c => c.knows.every(id => scenario.facts[id])), scenario.id)
  }
})

test('prospect prompts stay compact and hide unknown facts', () => {
  const scenario = COLD_SCENARIOS.find(s => s.id === 'swoogo-northstar')!
  const gate = scenario.characters.find(c => c.id === 'gatekeeper')!
  const prompt = prospectSystemPrompt(scenario, gate, 'skeptical')
  assert.ok(prompt.length < 2200)
  assert.match(prompt, /Priya/)
  assert.doesNotMatch(prompt, /1,200 attendees/)
  assert.doesNotMatch(prompt, /duplicate registrations/)
})

test('list scenarios without calling the model', async () => {
  const used = completes
  const listed = await call('GET', '/api/coldcall/scenarios')
  assert.equal(listed.status, 200)
  assert.equal(listed.data.scenarios.length, 9)
  assert.equal(listed.data.defaultMood, 'skeptical')
  assert.equal(listed.data.scenarios[0].facts, undefined)
  assert.ok(listed.data.scenarios[0].characters[0].opening)
  assert.equal(completes, used)
})

test('full call with transfer, hangup, debrief and save-deal', async () => {
  scripted = [
    JSON.stringify({
      say: 'One moment — transferring you to Dana.',
      hangup: false,
      transferTo: 'dana'
    }),
    JSON.stringify({
      say: 'We had duplicate registrations last spring. I have to jump.',
      hangup: true,
      transferTo: null
    }),
    JSON.stringify({
      score: 7,
      wentWell: ['Clear reason for the call', 'Got pain detail'],
      fix: [
        { issue: 'No next step', better: 'Can we pencil fifteen minutes Thursday?' },
        { issue: 'Missed budget owner', better: 'Who signs off on event tools?' },
        { issue: 'Too much product', better: 'What broke last registration cycle?' }
      ],
      reached: [],
      meddic: {
        metrics: 'Board cares about attendance and sponsor renewals',
        economicBuyer: 'Marcus Reyes, VP of Operations',
        decisionCriteria: '',
        decisionProcess: '',
        identifyPain: 'Duplicate registrations and wrong-name badges',
        champion: 'Priya runs registration day to day',
        timeline: 'Fall member summit is the real window; budget locks in February'
      }
    })
  ]
  const started = await call('POST', '/api/coldcall/start', {
    scenarioId: 'swoogo-northstar',
    characterId: 'gatekeeper',
    mood: 'skeptical'
  })
  assert.equal(started.status, 201)
  assert.match(started.data.transcript[0].text, /direct your call/)
  const sessionId = started.data.sessionId

  const transferred = await call('POST', '/api/coldcall/reply', {
    sessionId,
    line: 'Hi, this is Bret with Swoogo — can I speak with Dana on the events team?'
  })
  assert.equal(transferred.status, 200)
  assert.equal(transferred.data.character.id, 'dana')
  assert.ok(transferred.data.transcript.some((t: any) => t.speaker === 'Dana' && /Dana/.test(t.text)))

  const hung = await call('POST', '/api/coldcall/reply', {
    sessionId,
    line: 'What went wrong with registration last spring?'
  })
  assert.equal(hung.status, 200)
  assert.equal(hung.data.hangup, true)
  assert.equal(hung.data.ended, true)

  const ended = await call('POST', '/api/coldcall/end', { sessionId })
  assert.equal(ended.status, 200)
  assert.equal(ended.data.debrief.score, 7)
  assert.equal(ended.data.debrief.fix.length, 3)
  assert.ok(ended.data.debrief.reached.some((p: any) => p.name === 'Dana'))
  assert.match(ended.data.debrief.meddic.identifyPain, /Duplicate/)

  const saved = await call('POST', '/api/coldcall/save-deal', {
    prospectCompany: 'Northstar Media Events',
    meddic: ended.data.debrief.meddic
  })
  assert.equal(saved.status, 201)
  assert.equal(saved.data.deal.framework, 'meddicc')
  assert.match(saved.data.deal.name, /Northstar/)
  assert.ok(saved.data.score.total > 0)
  assert.ok(saved.data.evidence.some((e: any) => e.label === 'Specific pain' && e.level === 2))
})

test('failed model reply does not consume the seller turn', async () => {
  scripted = []
  const started = await call('POST', '/api/coldcall/start', {
    scenarioId: 'swoogo-northstar',
    characterId: 'dana',
    mood: 'hostile'
  })
  const sessionId = started.data.sessionId
  const failed = await call('POST', '/api/coldcall/reply', { sessionId, line: 'Quick question on badges?' })
  assert.equal(failed.status, 502)
  scripted = [
    JSON.stringify({ say: 'Make it fast.', hangup: false, transferTo: null })
  ]
  const ok = await call('POST', '/api/coldcall/reply', { sessionId, line: 'Quick question on badges?' })
  assert.equal(ok.status, 200)
  assert.equal(ok.data.userTurns, 1)
})

test('cold call JS is served', async () => {
  const file = await call('GET', '/cari_coldcall.js')
  assert.equal(file.status, 200)
  assert.match(file.data, /initColdCall/)
})

test('saveColdCallDeal maps notes onto MEDDICC criteria', () => {
  const deals = createDeals(openDb(':memory:'))
  const deal = saveColdCallDeal(deals, {
    dealName: 'Practice Co',
    meddic: {
      metrics: 'Attendance and renewals',
      economicBuyer: 'Marcus Reyes VP Ops',
      decisionCriteria: '',
      decisionProcess: '',
      identifyPain: 'Wrong-name badges',
      champion: 'Priya',
      timeline: 'Fall summit'
    }
  })
  const state = deals.state(deal.id)
  assert.equal(state.grades['buyer.named'], 2)
  assert.equal(state.grades['pain.specific'], 2)
  assert.equal(state.grades['metrics.outcome'], 2)
  assert.equal(state.grades['process.event'], 2)
  assert.equal(state.grades['criteria.business'], undefined)
})
