import type { IncomingMessage, ServerResponse } from 'node:http'
import { z } from 'zod'
import { FRAMEWORKS, criterionById, frameworkById } from './cari_frameworks.ts'
import { scoreDeal } from './cari_score.ts'
import { FunnelSchema, planFunnel } from './cari_funnel.ts'
import { QuizSchema, checkAnswer, makeProblem } from './cari_quiz.ts'
import { countQualified } from './cari_qualify.ts'
import { CloseSchema, localDate, signedInQuarter } from './cari_close.ts'
import { findGaps } from './cari_gaps.ts'
import { findEvidence } from './cari_evidence.ts'
import { helpContent } from './cari_help.ts'
import { nextQuestion, questionFor } from './cari_interview.ts'
import { turnChanges, quoteFound, isOwnPlan } from './cari_agent.ts'
import { AnswerSchema, DealIdSchema, NewDealSchema, ReaskSchema } from './cari_schema.ts'
import { HttpError, assertLocal, readJson, send, sendFile } from './cari_http.ts'
import { logger } from './cari_log.ts'
import type { Provider } from './cari_schema.ts'
import type { Deal, Deals } from '../DATA/cari_deals.ts'
import { COLD_SCENARIOS, publicScenario } from './coldcall/cari_cold_scenarios.ts'
import { createColdCall } from './coldcall/cari_cold_session.ts'
import { ColdLineSchema, ColdSaveSchema, ColdSessionSchema, ColdStartSchema } from './coldcall/cari_cold_schema.ts'
import { saveColdCallDeal } from './coldcall/cari_cold_save.ts'
import { COLD_MOODS } from './coldcall/cari_cold_prompt.ts'

export function createHandler(deals: Deals, provider: Provider, now = () => new Date()) {
  const cold = createColdCall(provider)

  const modelFail = (error: Error) => {
    logger.error('Model call failed', error)
    const hint =
      provider.name === 'claude'
        ? 'Check ANTHROPIC_API_KEY, or restart with CARI_PROVIDER=grok or local'
        : provider.name === 'grok'
          ? 'Check XAI_API_KEY, or restart with CARI_PROVIDER=local'
          : 'Check that llama-server is running'
    throw new HttpError(502, `The ${provider.name} model call failed: ${error.message.replace(/\.$/, '')}. ${hint}`)
  }
  const findDeal = (raw: string) => {
    const deal = deals.get(DealIdSchema.parse(raw))
    if (!deal) throw new HttpError(404, 'Deal not found')
    return deal
  }

  const view = (deal: Deal, focus?: string) => {
    const framework = frameworkById(deal.framework)
    const state = deals.state(deal.id)
    const closed = deals.closed().find(c => c.dealId === deal.id)
    return {
      deal,
      closed: closed ? { amount: closed.amount, closedAt: closed.closedAt } : null,
      provider: provider.name,
      score: scoreDeal(state.grades, framework),
      gaps: findGaps(state.grades, state.tailored, framework),
      evidence: findEvidence(state.grades, state.quotes, framework),
      next: focus ? questionFor(criterionById(focus)!, state) : nextQuestion(state, framework)
    }
  }

  // A criterion from another framework would be stored and then never scored.
  const ownCriterion = (deal: Deal, id: string) => {
    if (!frameworkById(deal.framework).criteria.some(c => c.id === id)) {
      throw new HttpError(400, 'That question is not part of this deal\'s framework')
    }
  }

  async function answer(dealId: number, body: z.infer<typeof AnswerSchema>) {
    const deal = deals.get(dealId)!
    ownCriterion(deal, body.criterionId)
    const criterion = criterionById(body.criterionId)!
    if (body.skip) {
      deals.saveTurn(deal.id, {
        criterionId: criterion.id, answer: '', skipped: true,
        followUp: null, customerQuestions: [], grades: {}, quotes: {}
      })
      return view(deal)
    }
    const before = deals.state(deal.id)
    const result = await provider
      .grade({
        dealName: deal.name,
        elementId: criterion.element,
        criterionId: criterion.id,
        question: questionFor(criterion, before).question,
        answer: body.answer,
        grades: before.grades
      })
      .catch((error: Error) => modelFail(error))
    const { grades, quotes } = turnChanges(deals.state(deal.id).grades, criterion.id, body.answer, result)
    deals.saveTurn(deal.id, {
      criterionId: criterion.id, answer: body.answer, skipped: false,
      followUp: result.followUp, customerQuestions: result.customerQuestions.slice(0, 3), grades, quotes
    })
    const unverified = result.grades.filter(
      g => g.level > 0 && criterionById(g.id)?.element === criterion.element && !quoteFound(g.quote, body.answer)
    ).length
    const planned = result.grades.filter(
      g => g.level > 0 && criterionById(g.id)?.element === criterion.element && isOwnPlan(g.id, g.quote) && quoteFound(g.quote, body.answer)
    ).length
    return { ...view(deal), unverified, planned }
  }

  async function route(req: IncomingMessage, res: ServerResponse) {
    assertLocal(req)
    const path = (req.url ?? '/').split('?')[0]
    if (req.method === 'POST' && path === '/api/funnel') {
      const inputs = FunnelSchema.parse(await readJson(req))
      const closed = deals.closed()
      const signed = signedInQuarter(closed, now())
      const plan = planFunnel(inputs, signed)
      // A signed deal is no longer in the funnel.
      const open = deals.list().filter(d => !closed.some(c => c.dealId === d.id))
      const counted = countQualified(
        open.map(d => ({ grades: deals.state(d.id).grades, framework: frameworkById(d.framework) }))
      )
      return send(res, 200, { ...plan, ...counted, signed, remaining: Math.max(plan.quarterQuota - signed, 0) })
    }
    if (req.method === 'POST' && path === '/api/quiz') return send(res, 200, makeProblem())
    if (req.method === 'POST' && path === '/api/quiz/check') {
      return send(res, 200, checkAnswer(QuizSchema.parse(await readJson(req))))
    }
    if (req.method === 'GET' && path === '/api/help') return send(res, 200, { frameworks: FRAMEWORKS.map(helpContent) })
    if (req.method === 'GET' && path === '/api/coldcall/scenarios') {
      return send(res, 200, {
        provider: provider.name,
        moods: COLD_MOODS,
        defaultMood: 'skeptical',
        scenarios: COLD_SCENARIOS.map(publicScenario)
      })
    }
    if (req.method === 'POST' && path === '/api/coldcall/start') {
      const body = ColdStartSchema.parse(await readJson(req))
      return send(res, 201, cold.start(body))
    }
    if (req.method === 'POST' && path === '/api/coldcall/reply') {
      const body = ColdLineSchema.parse(await readJson(req))
      try {
        return send(res, 200, await cold.reply(body.sessionId, body.line))
      } catch (error) {
        if (error instanceof HttpError) throw error
        return modelFail(error as Error)
      }
    }
    if (req.method === 'POST' && path === '/api/coldcall/end') {
      const body = ColdSessionSchema.parse(await readJson(req))
      return send(res, 200, await cold.end(body.sessionId))
    }
    if (req.method === 'POST' && path === '/api/coldcall/save-deal') {
      const body = ColdSaveSchema.parse(await readJson(req))
      const dealName =
        body.dealName?.trim() ||
        `${body.prospectCompany} (cold call)`
      const deal = saveColdCallDeal(deals, { dealName, meddic: body.meddic })
      return send(res, 201, view(deal))
    }
    const match = path.match(/^\/api\/deals(?:\/(\d+)(?:\/(answers|reask|close|reopen))?)?$/)
    if (!match) {
      if (req.method !== 'GET') throw new HttpError(404, 'Not found')
      return sendFile(res, path)
    }
    const [, id, action] = match
    const route = `${req.method} ${action ?? (id ? 'deal' : 'deals')}`
    if (route === 'GET deals') return send(res, 200, { deals: deals.list(), provider: provider.name })
    if (route === 'POST deals') {
      const { name, framework } = NewDealSchema.parse(await readJson(req))
      return send(res, 201, view(deals.create(name, framework)))
    }
    if (route === 'GET deal') return send(res, 200, view(findDeal(id)))
    if (route === 'POST answers') {
      const body = AnswerSchema.parse(await readJson(req))
      return send(res, 200, await answer(findDeal(id).id, body))
    }
    if (route === 'POST close') {
      const { amount } = CloseSchema.parse(await readJson(req))
      const deal = findDeal(id)
      deals.close(deal.id, amount, localDate(now()))
      return send(res, 200, view(deal))
    }
    if (route === 'POST reopen') {
      await readJson(req)
      const deal = findDeal(id)
      deals.reopen(deal.id)
      return send(res, 200, view(deal))
    }
    if (route === 'POST reask') {
      const { criterionId } = ReaskSchema.parse(await readJson(req))
      const deal = findDeal(id)
      ownCriterion(deal, criterionId)
      deals.reask(deal.id, criterionId)
      return send(res, 200, view(deal, criterionId))
    }
    throw new HttpError(405, 'Method not allowed')
  }

  return (req: IncomingMessage, res: ServerResponse) => {
    route(req, res).catch(error => {
      logger.error(`${req.method} ${req.url} failed`, error)
      if (error instanceof z.ZodError) return send(res, 400, { error: error.issues[0].message })
      if (error instanceof HttpError) return send(res, error.status, { error: error.message })
      send(res, 500, { error: 'Something went wrong. See the server log.' })
    })
  }
}
