import Anthropic from '@anthropic-ai/sdk'
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod'
import { systemPrompt, userPrompt } from '../cari_prompt.ts'
import { frameworkOfElement } from '../cari_frameworks.ts'
import { TurnSchema } from '../cari_schema.ts'
import { logger } from '../cari_log.ts'
import type { Provider } from '../cari_schema.ts'

export function createClaude(model: string): Provider {
  const client = new Anthropic()
  const tuned = !model.includes('haiku')
  return {
    name: 'claude',
    async grade(input) {
      const response = await client.beta.messages.parse({
        model,
        max_tokens: 16000,
        ...(tuned ? { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' as const } : {}),
        system: [{ type: 'text', text: systemPrompt(frameworkOfElement(input.elementId)), cache_control: { type: 'ephemeral' } }],
        messages: [{ role: 'user', content: userPrompt(input) }],
        output_config: { effort: 'low', format: betaZodOutputFormat(TurnSchema) }
      })
      logger.info('Claude usage', response.usage)
      if (response.stop_reason !== 'end_turn') throw new Error(`Claude stopped early: ${response.stop_reason}`)
      return TurnSchema.parse(response.parsed_output)
    }
  }
}
