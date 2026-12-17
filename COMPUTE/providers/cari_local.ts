import { z } from 'zod'
import { systemPrompt, userPrompt } from '../cari_prompt.ts'
import { TurnSchema } from '../cari_schema.ts'
import { criteriaOf, frameworkOfElement } from '../cari_frameworks.ts'
import type { Provider } from '../cari_schema.ts'

const Completion = z.object({
  choices: z.array(z.object({ message: z.object({ content: z.string() }) })).min(1)
})

function turnSchema(elementId: string) {
  const schema = z.toJSONSchema(TurnSchema) as any
  const grades = schema.properties.grades
  const ids = criteriaOf(elementId).map(c => c.id)
  grades.minItems = ids.length
  grades.maxItems = ids.length
  grades.items.properties.id = { type: 'string', enum: ids }
  return schema
}

async function chat(
  baseUrl: string,
  body: Record<string, unknown>
) {
  const response = await fetch(new URL('/v1/chat/completions', baseUrl), {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    signal: AbortSignal.timeout(180_000),
    body: JSON.stringify(body)
  })
  if (!response.ok) throw new Error(`Local model returned HTTP ${response.status}`)
  const completion = Completion.parse(await response.json())
  return completion.choices[0].message.content
}

export function createLocal(baseUrl: string): Provider {
  return {
    name: 'local',
    async grade(input) {
      const content = await chat(baseUrl, {
        temperature: 0,
        max_tokens: 2000,
        messages: [
          { role: 'system', content: systemPrompt(frameworkOfElement(input.elementId)) },
          { role: 'user', content: userPrompt(input) }
        ],
        json_schema: turnSchema(input.elementId)
      })
      return TurnSchema.parse(JSON.parse(content))
    },
    async complete(options) {
      return chat(baseUrl, {
        temperature: options.temperature ?? 0,
        max_tokens: options.maxTokens,
        messages: options.messages,
        ...(options.jsonSchema ? { json_schema: options.jsonSchema } : {})
      })
    }
  }
}
