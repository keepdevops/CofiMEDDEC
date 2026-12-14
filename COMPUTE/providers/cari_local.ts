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

export function createLocal(baseUrl: string): Provider {
  return {
    name: 'local',
    async grade(input) {
      const response = await fetch(new URL('/v1/chat/completions', baseUrl), {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        signal: AbortSignal.timeout(180_000),
        body: JSON.stringify({
          temperature: 0,
          max_tokens: 2000,
          messages: [
            { role: 'system', content: systemPrompt(frameworkOfElement(input.elementId)) },
            { role: 'user', content: userPrompt(input) }
          ],
          json_schema: turnSchema(input.elementId)
        })
      })
      if (!response.ok) throw new Error(`Local model returned HTTP ${response.status}`)
      const completion = Completion.parse(await response.json())
      return TurnSchema.parse(JSON.parse(completion.choices[0].message.content))
    }
  }
}
