import { z } from 'zod'
import { systemPrompt, userPrompt } from '../cari_prompt.ts'
import { TurnSchema } from '../cari_schema.ts'
import { criteriaOf, frameworkOfElement } from '../cari_frameworks.ts'
import type { ChatMessage, Provider } from '../cari_schema.ts'

const ResponseBody = z.object({
  status: z.string().optional(),
  output: z.array(z.object({
    type: z.string(),
    content: z.array(z.object({
      type: z.string(),
      text: z.string().optional()
    })).optional()
  })).optional(),
  error: z.object({ message: z.string() }).nullable().optional()
})

function turnSchema(elementId: string) {
  const schema = z.toJSONSchema(TurnSchema) as any
  delete schema.$schema
  const grades = schema.properties.grades
  const ids = criteriaOf(elementId).map(c => c.id)
  grades.minItems = ids.length
  grades.maxItems = ids.length
  grades.items.properties.id = { type: 'string', enum: ids }
  return schema
}

function apiKey() {
  const key = process.env.XAI_API_KEY || process.env.GROK_API_KEY
  if (!key) throw new Error('Set XAI_API_KEY')
  return key
}

function outputText(body: z.infer<typeof ResponseBody>) {
  if (body.error?.message) throw new Error(body.error.message)
  if (body.status && body.status !== 'completed') throw new Error(`Grok stopped early: ${body.status}`)
  const message = body.output?.find(item => item.type === 'message')
  const text = message?.content?.find(part => part.type === 'output_text')?.text
  if (!text) throw new Error('Grok returned no text')
  return text
}

async function respond(
  baseUrl: string,
  model: string,
  messages: ChatMessage[],
  maxTokens: number,
  temperature: number,
  jsonSchema?: unknown
) {
  const root = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`
  const response = await fetch(new URL('responses', root), {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer ${apiKey()}`
    },
    signal: AbortSignal.timeout(180_000),
    body: JSON.stringify({
      model,
      input: messages,
      store: false,
      temperature,
      max_output_tokens: maxTokens,
      reasoning: { effort: 'low' },
      ...(jsonSchema
        ? { text: { format: { type: 'json_schema', name: 'cari', schema: jsonSchema, strict: true } } }
        : {})
    })
  })
  const raw = await response.text()
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    throw new Error(response.ok ? 'Grok returned no JSON' : `Grok returned HTTP ${response.status}`)
  }
  if (!response.ok) {
    const message = z.object({ error: z.object({ message: z.string() }) }).safeParse(parsed)
    throw new Error(message.success ? message.data.error.message : `Grok returned HTTP ${response.status}`)
  }
  return outputText(ResponseBody.parse(parsed))
}

export function createGrok(model: string, baseUrl: string): Provider {
  return {
    name: 'grok',
    async grade(input) {
      const content = await respond(
        baseUrl,
        model,
        [
          { role: 'system', content: systemPrompt(frameworkOfElement(input.elementId)) },
          { role: 'user', content: userPrompt(input) }
        ],
        2000,
        0,
        turnSchema(input.elementId)
      )
      return TurnSchema.parse(JSON.parse(content))
    },
    async complete(options) {
      return respond(
        baseUrl,
        model,
        options.messages,
        options.maxTokens,
        options.temperature ?? 0,
        options.jsonSchema
      )
    }
  }
}
