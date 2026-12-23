import { z } from 'zod'
import { FRAMEWORKS, criterionById } from './cari_frameworks.ts'

export const TurnSchema = z.object({
  grades: z.array(z.object({ id: z.string(), level: z.literal([0, 1, 2]), quote: z.string() })),
  followUp: z.string().nullable(),
  customerQuestions: z.array(z.string())
})

export type TurnResult = z.infer<typeof TurnSchema>

export type TurnInput = {
  dealName: string
  elementId: string
  criterionId: string
  question: string
  answer: string
  grades: Record<string, number>
}

export type ChatMessage = {
  role: 'system' | 'user' | 'assistant'
  content: string
}

export type CompleteOptions = {
  messages: ChatMessage[]
  maxTokens: number
  temperature?: number
  jsonSchema?: unknown
}

export type Provider = {
  name: 'claude' | 'grok' | 'local'
  grade: (input: TurnInput) => Promise<TurnResult>
  complete: (options: CompleteOptions) => Promise<string>
}

const criterionId = z.string().refine(id => criterionById(id) !== undefined, 'Unknown criterion')

export const NewDealSchema = z.object({
  name: z.string().trim().min(1, 'Enter a deal name').max(120, 'Deal name is too long'),
  framework: z.enum(FRAMEWORKS.map(f => f.id), 'Unknown framework').default('meddicc')
})

export const AnswerSchema = z
  .strictObject({
    criterionId,
    skip: z.boolean().default(false),
    answer: z.string().trim().max(4000, 'Answer is over 4000 characters').default('')
  })
  .refine(body => body.skip || body.answer.length > 0, 'Enter an answer')

export const ReaskSchema = z.object({ criterionId })

export const DealIdSchema = z.coerce.number().int().positive()

export const ConfigSchema = z.object({
  CARI_PROVIDER: z.enum(['claude', 'grok', 'local']).default('claude'),
  CARI_PORT: z.coerce.number().int().min(1).max(65535).default(4317),
  CARI_DB: z.string().min(1).default('DATA/store/cari_meddic.db'),
  CARI_CLAUDE_MODEL: z.string().min(1).default('claude-opus-5-5'),
  CARI_GROK_MODEL: z.string().min(1).default('grok-4.7'),
  CARI_GROK_URL: z.url().default('https://api.grok.com/v1'),
  CARI_LOCAL_URL: z.url().default('http://127.0.0.1:8080')
})
