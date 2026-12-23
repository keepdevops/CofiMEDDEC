import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { createGrok } from '../COMPUTE/providers/cari_grok.ts'

const input = { dealName: 'Acme', elementId: 'pain', criterionId: 'pain.cost', question: 'Q?', answer: 'A', grades: {} }
const turn = { grades: [], followUp: null, customerQuestions: ['Why now?'] }

const bodies: any[] = []

async function fake(text: string, status = 200) {
  const server = createServer(async (req, res) => {
    let raw = ''
    for await (const chunk of req) raw += chunk
    bodies.push({ url: req.url, auth: req.headers.authorization, body: JSON.parse(raw) })
    res.writeHead(status, { 'content-type': 'application/json' })
    res.end(status === 200
      ? JSON.stringify({
          status: 'completed',
          output: [
            { type: 'reasoning', summary: [{ type: 'summary_text', text: 'thinking' }] },
            { type: 'message', role: 'assistant', content: [{ type: 'output_text', text }] }
          ]
        })
      : JSON.stringify({ error: { message: text } }))
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const { port } = server.address() as { port: number }
  return { server, url: `http://127.0.0.1:${port}/v1` }
}

test('grok provider grades with a stored-off schema request', async () => {
  process.env.XAI_API_KEY = 'test-key'
  const { server, url } = await fake(JSON.stringify(turn))
  assert.deepEqual(await createGrok('grok-4.7', url).grade(input), turn)
  const seen = bodies.at(-1)
  assert.equal(seen.url, '/v1/responses')
  assert.equal(seen.auth, 'Bearer test-key')
  assert.equal(seen.body.model, 'grok-4.7')
  assert.equal(seen.body.store, false)
  assert.equal(seen.body.temperature, 0)
  assert.equal(seen.body.reasoning.effort, 'low')
  assert.equal(seen.body.text.format.type, 'json_schema')
  assert.equal(seen.body.text.format.strict, true)
  assert.equal(seen.body.text.format.schema.properties.grades.minItems, 4)
  assert.deepEqual(seen.body.text.format.schema.properties.grades.items.properties.id.enum.slice(0, 2), ['pain.specific', 'pain.cost'])
  assert.equal(seen.body.text.format.schema.$schema, undefined)
  server.close()
})

test('grok provider grades a BANT element with the BANT rubric only', async () => {
  process.env.XAI_API_KEY = 'test-key'
  const { server, url } = await fake(JSON.stringify({ grades: [], followUp: null, customerQuestions: [] }))
  await createGrok('grok-4.7', url).grade({ ...input, elementId: 'bant-budget', criterionId: 'bant-budget.funds' })
  const { body } = bodies.at(-1)
  assert.match(body.input[0].content, /BANT[\s\S]*bant-budget\.funds/)
  assert.doesNotMatch(body.input[0].content, /metrics\.outcome/)
  assert.deepEqual(body.text.format.schema.properties.grades.items.properties.id.enum, ['bant-budget.funds', 'bant-budget.fit'])
  assert.equal(body.text.format.schema.properties.grades.minItems, 2)
  server.close()
})

test('grok provider throws on bad model output', async () => {
  process.env.XAI_API_KEY = 'test-key'
  const { server, url } = await fake('not json')
  await assert.rejects(createGrok('grok-4.7', url).grade(input))
  server.close()
})

test('grok provider complete returns response text for cold call', async () => {
  process.env.XAI_API_KEY = 'test-key'
  const { server, url } = await fake('{"say":"Hi","hangup":false,"transferTo":null}')
  const text = await createGrok('grok-4.7', url).complete({
    messages: [{ role: 'user', content: 'hello' }],
    maxTokens: 80,
    temperature: 0.5,
    jsonSchema: { type: 'object' }
  })
  assert.match(text, /"say"/)
  assert.equal(bodies.at(-1).body.max_output_tokens, 80)
  assert.equal(bodies.at(-1).body.temperature, 0.5)
  assert.deepEqual(bodies.at(-1).body.text.format.schema, { type: 'object' })
  server.close()
})

test('grok provider reports an API error and a missing key', async () => {
  process.env.XAI_API_KEY = 'test-key'
  const { server, url } = await fake('bad key', 401)
  await assert.rejects(createGrok('grok-4.7', url).grade(input), /bad key/)
  server.close()
  delete process.env.XAI_API_KEY
  delete process.env.GROK_API_KEY
  await assert.rejects(createGrok('grok-4.7', 'http://127.0.0.1:9/v1').grade(input), /Set XAI_API_KEY/)
})
