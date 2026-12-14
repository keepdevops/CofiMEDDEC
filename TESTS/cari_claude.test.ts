import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { createClaude } from '../COMPUTE/providers/cari_claude.ts'

const input = { dealName: 'Acme', elementId: 'pain', criterionId: 'pain.cost', question: 'Q?', answer: 'A', grades: {} }
const turn = { grades: [], followUp: null, customerQuestions: ['Why now?'] }

test('claude provider sends a cached schema request and handles refusal', async () => {
  let stop = 'end_turn'
  const seen: any[] = []
  const server = createServer(async (req, res) => {
    let text = ''
    for await (const chunk of req) text += chunk
    seen.push({ body: JSON.parse(text), beta: req.headers['anthropic-beta'] })
    res.writeHead(200, { 'content-type': 'application/json' })
    res.end(JSON.stringify({
      id: 'msg_1', type: 'message', role: 'assistant', model: 'claude-opus-5-5', stop_reason: stop,
      content: stop === 'end_turn' ? [{ type: 'text', text: JSON.stringify(turn) }] : [],
      usage: { input_tokens: 1, output_tokens: 1 }
    }))
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  process.env.ANTHROPIC_BASE_URL = `http://127.0.0.1:${(server.address() as { port: number }).port}`
  process.env.ANTHROPIC_API_KEY = 'test-key'
  const provider = createClaude('claude-opus-5-5')
  assert.deepEqual(await provider.grade(input), turn)
  const { body, beta } = seen[0]
  assert.equal(body.model, 'claude-opus-5-5')
  assert.equal(body.fallbacks, 'default')
  assert.match(String(beta), /server-side-fallback-2026-07-01/)
  assert.equal(body.system[0].cache_control.type, 'ephemeral')
  assert.equal(body.output_config.effort, 'low')
  assert.equal(body.output_config.format.type, 'json_schema')
  await provider.grade({ ...input, elementId: 'spiced-pain', criterionId: 'spiced-pain.problem' })
  assert.match(seen[1].body.system[0].text, /SPICED[\s\S]*spiced-pain\.problem/)
  assert.doesNotMatch(seen[1].body.system[0].text, /metrics\.outcome/)
  stop = 'refusal'
  await assert.rejects(provider.grade(input), /refusal/)
  server.close()
})
