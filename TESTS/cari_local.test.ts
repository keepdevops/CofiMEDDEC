import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { createLocal } from '../COMPUTE/providers/cari_local.ts'

const input = { dealName: 'Acme', elementId: 'pain', criterionId: 'pain.cost', question: 'Q?', answer: 'A', grades: {} }

const bodies: any[] = []

async function fake(content: string) {
  const server = createServer(async (req, res) => {
    let text = ''
    for await (const chunk of req) text += chunk
    bodies.push(JSON.parse(text))
    res.end(JSON.stringify({ choices: [{ message: { content } }] }))
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const { port } = server.address() as { port: number }
  return { server, url: `http://127.0.0.1:${port}` }
}

test('local provider returns a validated turn', async () => {
  const turn = { grades: [], followUp: null, customerQuestions: ['Why now?'] }
  const { server, url } = await fake(JSON.stringify(turn))
  assert.deepEqual(await createLocal(url).grade(input), turn)
  assert.equal(bodies.at(-1).json_schema.properties.grades.minItems, 4)
  assert.deepEqual(bodies.at(-1).json_schema.properties.grades.items.properties.id.enum.slice(0, 2), ['pain.specific', 'pain.cost'])
  server.close()
})

test('local provider throws on bad model output', async () => {
  const { server, url } = await fake('not json')
  await assert.rejects(createLocal(url).grade(input))
  server.close()
})

test('local provider complete returns chat text for cold call', async () => {
  const { server, url } = await fake('{"say":"Hi","hangup":false,"transferTo":null}')
  const text = await createLocal(url).complete({
    messages: [{ role: 'user', content: 'hello' }],
    maxTokens: 80,
    temperature: 0.5,
    jsonSchema: { type: 'object' }
  })
  assert.match(text, /"say"/)
  assert.equal(bodies.at(-1).max_tokens, 80)
  assert.equal(bodies.at(-1).temperature, 0.5)
  server.close()
})

test('local provider grades a BANT element with the BANT rubric only', async () => {
  const { server, url } = await fake(JSON.stringify({ grades: [], followUp: null, customerQuestions: [] }))
  await createLocal(url).grade({ ...input, elementId: 'bant-budget', criterionId: 'bant-budget.funds' })
  const { messages, json_schema } = bodies.at(-1)
  assert.match(messages[0].content, /BANT[\s\S]*bant-budget\.funds/)
  assert.doesNotMatch(messages[0].content, /metrics\.outcome/)
  assert.deepEqual(json_schema.properties.grades.items.properties.id.enum, ['bant-budget.funds', 'bant-budget.fit'])
  assert.equal(json_schema.properties.grades.minItems, 2)
  server.close()
})
