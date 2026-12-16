import type { ColdCharacter, ColdScenario } from './cari_cold_scenarios.ts'

export type ColdMood = 'skeptical' | 'friendly' | 'hostile'

export const COLD_MOODS: ColdMood[] = ['skeptical', 'friendly', 'hostile']

const moodLine: Record<ColdMood, string> = {
  skeptical: 'Busy and somewhat skeptical. Brush-offs are normal. Warm up only if the seller earns it.',
  friendly: 'Polite and open to a short discovery conversation, still protective of time.',
  hostile: 'Irritable and blunt. Quick to hang up on a pitch or a ramble.'
}

export function prospectSystemPrompt(
  scenario: ColdScenario,
  character: ColdCharacter,
  mood: ColdMood
) {
  const known = character.knows
    .map(id => scenario.facts[id])
    .filter(Boolean)
    .map(f => `- ${f}`)
    .join('\n')
  const transfers = character.canTransferTo.length
    ? character.canTransferTo.join(', ')
    : 'none'
  return [
    `You are ${character.name}, ${character.title} at ${scenario.prospectCompany} on a live phone call.`,
    `Personality: ${character.personality}`,
    `Mood: ${moodLine[mood]}`,
    `Caller is an SDR at ${scenario.seller.company}. Product: ${scenario.seller.product}.`,
    `Company context: ${scenario.context}`,
    'Stay in character. Spoken phone style. 1-2 short sentences max. Never coach the seller. Never admit you are AI or break role.',
    'Only share facts you know, and only when asked a good specific question. Otherwise deflect with objections.',
    `Facts you know:\n${known || '- (none beyond your role)'}`,
    `Objections you may use: ${scenario.objections.join('; ')}`,
    `You may transfer only to: ${transfers}. Set transferTo to that id when you hand off; otherwise null.`,
    'Set hangup true if out of time, annoyed, done, or the seller rambles with no question.',
    'Reply with JSON only: {"say":"...","hangup":false,"transferTo":null}'
  ].join('\n')
}

export function prospectUserPrompt(sellerLine: string, speakerLabel: string) {
  return `${speakerLabel} says: ${sellerLine}`
}

export function debriefSystemPrompt() {
  return [
    'You are a cold-call coach debriefing an SDR practice call.',
    'Score 0-10 on discovery quality, control of the call, objection handling, and next step.',
    'wentWell: 2-4 short bullets of what worked.',
    'fix: 3-4 items, each with issue and a better example line the SDR could say.',
    'reached: people spoken with; map meddicRole from context (gatekeeper, evaluator, champion, economic_buyer, user, other).',
    'meddic: extract only what the prospect actually said on the call. Empty string if unknown.',
    'Fields: metrics, economicBuyer, decisionCriteria, decisionProcess, identifyPain, champion, timeline.',
    'Reply JSON only with keys: score, wentWell, fix, reached, meddic.'
  ].join('\n')
}

export function debriefUserPrompt(input: {
  sellerCompany: string
  prospectCompany: string
  transcript: { speaker: string; text: string }[]
  reached: { name: string; title: string; meddicRole: string }[]
}) {
  const lines = input.transcript.map(t => `${t.speaker}: ${t.text}`).join('\n')
  const cast = input.reached.map(r => `${r.name} (${r.title}) → ${r.meddicRole}`).join('; ')
  return [
    `Seller company: ${input.sellerCompany}`,
    `Prospect company: ${input.prospectCompany}`,
    `People reached: ${cast || 'none'}`,
    'Transcript:',
    lines || '(empty)'
  ].join('\n')
}

export const ProspectReplySchema = {
  type: 'object',
  properties: {
    say: { type: 'string' },
    hangup: { type: 'boolean' },
    transferTo: { type: ['string', 'null'] }
  },
  required: ['say', 'hangup', 'transferTo'],
  additionalProperties: false
}

export const DebriefJsonSchema = {
  type: 'object',
  properties: {
    score: { type: 'integer', minimum: 0, maximum: 10 },
    wentWell: { type: 'array', items: { type: 'string' } },
    fix: {
      type: 'array',
      items: {
        type: 'object',
        properties: { issue: { type: 'string' }, better: { type: 'string' } },
        required: ['issue', 'better'],
        additionalProperties: false
      }
    },
    reached: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          title: { type: 'string' },
          meddicRole: { type: 'string' }
        },
        required: ['name', 'title', 'meddicRole'],
        additionalProperties: false
      }
    },
    meddic: {
      type: 'object',
      properties: {
        metrics: { type: 'string' },
        economicBuyer: { type: 'string' },
        decisionCriteria: { type: 'string' },
        decisionProcess: { type: 'string' },
        identifyPain: { type: 'string' },
        champion: { type: 'string' },
        timeline: { type: 'string' }
      },
      required: [
        'metrics',
        'economicBuyer',
        'decisionCriteria',
        'decisionProcess',
        'identifyPain',
        'champion',
        'timeline'
      ],
      additionalProperties: false
    }
  },
  required: ['score', 'wentWell', 'fix', 'reached', 'meddic'],
  additionalProperties: false
}
