import { randomUUID } from 'node:crypto'
import { HttpError } from '../cari_http.ts'
import {
  coldScenarioById,
  type ColdCharacter,
  type ColdScenario
} from './cari_cold_scenarios.ts'
import {
  debriefSystemPrompt,
  debriefUserPrompt,
  DebriefJsonSchema,
  prospectSystemPrompt,
  prospectUserPrompt,
  ProspectReplySchema,
  type ColdMood
} from './cari_cold_prompt.ts'
import { DebriefParsed, ProspectReplyParsed, type Debrief } from './cari_cold_schema.ts'
import type { CompleteOptions, Provider } from '../cari_schema.ts'

export type TranscriptLine = {
  role: 'seller' | 'prospect'
  speaker: string
  characterId: string | null
  text: string
}

type Session = {
  id: string
  scenario: ColdScenario
  mood: ColdMood
  character: ColdCharacter
  transcript: TranscriptLine[]
  reached: Map<string, ColdCharacter>
  userTurns: number
  rambles: number
  ended: boolean
  endReason: string | null
  debrief: Debrief | null
}

const MAX_USER_TURNS = 14
const RAMBLE_CHARS = 420
const REPLY_MAX_TOKENS = 120
const DEBRIEF_MAX_TOKENS = 700

const sessions = new Map<string, Session>()

function characterOf(scenario: ColdScenario, id: string) {
  const character = scenario.characters.find(c => c.id === id)
  if (!character) throw new HttpError(400, 'Unknown character for this scenario')
  return character
}

function getSession(id: string) {
  const session = sessions.get(id)
  if (!session) throw new HttpError(404, 'Call not found. Start a new call.')
  return session
}

function extractJson(text: string) {
  const trimmed = text.trim()
  try {
    return JSON.parse(trimmed)
  } catch {
    const start = trimmed.indexOf('{')
    const end = trimmed.lastIndexOf('}')
    if (start >= 0 && end > start) return JSON.parse(trimmed.slice(start, end + 1))
    throw new Error('Model did not return JSON')
  }
}

async function completeJson(provider: Provider, options: CompleteOptions) {
  const raw = await provider.complete(options)
  return extractJson(raw)
}

function publicSession(session: Session) {
  return {
    sessionId: session.id,
    scenarioId: session.scenario.id,
    scenarioTitle: session.scenario.title,
    prospectCompany: session.scenario.prospectCompany,
    seller: session.scenario.seller,
    mood: session.mood,
    character: {
      id: session.character.id,
      name: session.character.name,
      title: session.character.title,
      meddicRole: session.character.meddicRole
    },
    transcript: session.transcript,
    ended: session.ended,
    endReason: session.endReason,
    userTurns: session.userTurns,
    maxTurns: MAX_USER_TURNS
  }
}

export function createColdCall(provider: Provider) {
  async function debriefSession(session: Session) {
    const reached = [...session.reached.values()].map(c => ({
      name: c.name,
      title: c.title,
      meddicRole: c.meddicRole
    }))
    const raw = await completeJson(provider, {
      messages: [
        { role: 'system', content: debriefSystemPrompt() },
        {
          role: 'user',
          content: debriefUserPrompt({
            sellerCompany: session.scenario.seller.company,
            prospectCompany: session.scenario.prospectCompany,
            transcript: session.transcript.map(t => ({ speaker: t.speaker, text: t.text })),
            reached
          })
        }
      ],
      maxTokens: DEBRIEF_MAX_TOKENS,
      temperature: 0,
      jsonSchema: DebriefJsonSchema
    })
    const parsed = DebriefParsed.parse(raw)
    if (!parsed.reached.length) parsed.reached = reached
    // Prefer server-known cast mapping when the model drifts.
    parsed.reached = reached.length
      ? reached.map(r => {
          const hit = parsed.reached.find(p => p.name === r.name)
          return hit ? { ...r, meddicRole: hit.meddicRole || r.meddicRole } : r
        })
      : parsed.reached
    parsed.fix = parsed.fix.slice(0, 4)
    parsed.wentWell = parsed.wentWell.slice(0, 4)
    session.debrief = parsed
    return parsed
  }

  return {
    start(input: { scenarioId: string; characterId: string; mood: ColdMood }) {
      const scenario = coldScenarioById(input.scenarioId)
      if (!scenario) throw new HttpError(400, 'Unknown scenario')
      const character = characterOf(scenario, input.characterId)
      const session: Session = {
        id: randomUUID(),
        scenario,
        mood: input.mood,
        character,
        transcript: [
          {
            role: 'prospect',
            speaker: character.name,
            characterId: character.id,
            text: character.opening
          }
        ],
        reached: new Map([[character.id, character]]),
        userTurns: 0,
        rambles: 0,
        ended: false,
        endReason: null,
        debrief: null
      }
      sessions.set(session.id, session)
      return publicSession(session)
    },

    async reply(sessionId: string, line: string) {
      const session = getSession(sessionId)
      if (session.ended) throw new HttpError(409, 'This call already ended')

      session.transcript.push({
        role: 'seller',
        speaker: 'You',
        characterId: null,
        text: line
      })
      session.userTurns += 1
      if (line.length >= RAMBLE_CHARS) session.rambles += 1

      const forceHangup =
        session.userTurns >= MAX_USER_TURNS ||
        (session.rambles >= 2 && line.length >= RAMBLE_CHARS)

      const history = session.transcript.slice(-10).map(t => ({
        role: (t.role === 'seller' ? 'user' : 'assistant') as 'user' | 'assistant',
        content:
          t.role === 'seller'
            ? prospectUserPrompt(t.text, 'Seller')
            : t.text
      }))

      let reply
      try {
        const raw = await completeJson(provider, {
          messages: [
            {
              role: 'system',
              content: prospectSystemPrompt(session.scenario, session.character, session.mood)
            },
            ...history
          ],
          maxTokens: REPLY_MAX_TOKENS,
          temperature: 0.6,
          jsonSchema: ProspectReplySchema
        })
        reply = ProspectReplyParsed.parse(raw)
      } catch (error) {
        // Roll back the seller line so a retry does not double-count.
        session.transcript.pop()
        session.userTurns -= 1
        if (line.length >= RAMBLE_CHARS) session.rambles -= 1
        throw error
      }

      let say = reply.say.trim() || '...'
      let hangup = reply.hangup || forceHangup
      let endReason: string | null = null
      if (forceHangup && !reply.hangup) {
        endReason =
          session.userTurns >= MAX_USER_TURNS
            ? 'Prospect hung up — out of time.'
            : 'Prospect hung up — the pitch ran long.'
        if (!/bye|email|later|got to|have to go|another call/i.test(say)) {
          say = `${say} I have to go — send an email.`
        }
        hangup = true
      } else if (reply.hangup) {
        endReason = 'Prospect ended the call.'
      }

      session.transcript.push({
        role: 'prospect',
        speaker: session.character.name,
        characterId: session.character.id,
        text: say
      })

      if (!hangup && reply.transferTo) {
        const nextId = reply.transferTo
        if (session.character.canTransferTo.includes(nextId)) {
          const next = characterOf(session.scenario, nextId)
          session.character = next
          session.reached.set(next.id, next)
          session.transcript.push({
            role: 'prospect',
            speaker: next.name,
            characterId: next.id,
            text: next.opening
          })
        }
      }

      if (hangup) {
        session.ended = true
        session.endReason = endReason ?? 'Call ended.'
      }

      return {
        ...publicSession(session),
        say,
        hangup
      }
    },

    async end(sessionId: string) {
      const session = getSession(sessionId)
      if (!session.ended) {
        session.ended = true
        session.endReason = session.endReason ?? 'You ended the call.'
      }
      if (!session.debrief) {
        try {
          await debriefSession(session)
        } catch (error) {
          throw new HttpError(
            502,
            `The ${provider.name} model call failed: ${String((error as Error).message).replace(/\.$/, '')}. ${
              provider.name === 'local'
                ? 'Check that llama-server is running'
                : provider.name === 'grok'
                  ? 'Check XAI_API_KEY'
                  : 'Check ANTHROPIC_API_KEY'
            }`
          )
        }
      }
      return {
        ...publicSession(session),
        debrief: session.debrief
      }
    },

    peek(sessionId: string) {
      const session = getSession(sessionId)
      return { ...publicSession(session), debrief: session.debrief }
    },

    /** Test helper */
    _sessions: sessions
  }
}

export type ColdCall = ReturnType<typeof createColdCall>
