import { z } from 'zod'
import { COLD_MOODS } from './cari_cold_prompt.ts'
import { COLD_SCENARIOS } from './cari_cold_scenarios.ts'

const scenarioIds = COLD_SCENARIOS.map(s => s.id) as [string, ...string[]]

export const ColdStartSchema = z.object({
  scenarioId: z.enum(scenarioIds),
  characterId: z.string().trim().min(1).max(64),
  mood: z.enum(COLD_MOODS).default('skeptical')
})

export const ColdSessionSchema = z.object({
  sessionId: z.string().uuid()
})

export const ColdLineSchema = ColdSessionSchema.extend({
  line: z.string().trim().min(1, 'Say something').max(800, 'Keep it under 800 characters')
})

export const ColdSaveSchema = z.object({
  sessionId: z.string().uuid().optional(),
  dealName: z.string().trim().min(1).max(120).optional(),
  meddic: z.object({
    metrics: z.string(),
    economicBuyer: z.string(),
    decisionCriteria: z.string(),
    decisionProcess: z.string(),
    identifyPain: z.string(),
    champion: z.string(),
    timeline: z.string()
  }),
  prospectCompany: z.string().trim().min(1).max(120),
  scenarioTitle: z.string().trim().min(1).max(160).optional()
})

export const ProspectReplyParsed = z.object({
  say: z.string(),
  hangup: z.boolean().default(false),
  transferTo: z.string().nullable().default(null)
})

export const DebriefParsed = z.object({
  score: z.number().int().min(0).max(10),
  wentWell: z.array(z.string()).default([]),
  fix: z
    .array(z.object({ issue: z.string(), better: z.string() }))
    .default([]),
  reached: z
    .array(
      z.object({
        name: z.string(),
        title: z.string(),
        meddicRole: z.string()
      })
    )
    .default([]),
  meddic: z.object({
    metrics: z.string().default(''),
    economicBuyer: z.string().default(''),
    decisionCriteria: z.string().default(''),
    decisionProcess: z.string().default(''),
    identifyPain: z.string().default(''),
    champion: z.string().default(''),
    timeline: z.string().default('')
  })
})

export type Debrief = z.infer<typeof DebriefParsed>
