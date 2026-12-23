import { api } from './cari_api.js'
import { renderScorecard, renderGaps, element } from './cari_scorecard.js'
import { renderQuestion } from './cari_interview.js'
import { initFunnel } from './cari_funnel.js'
import { initQuiz } from './cari_quiz.js'
import { renderClose } from './cari_close.js'
import { initHelp } from './cari_help.js'
import { renderEvidence } from './cari_evidence.js'
import { initColdCall } from './cari_coldcall.js'
import { initDictate } from './cari_dictate.js'

const byId = id => document.getElementById(id)
let current = null

function setStatus(message, failed = false) {
  byId('cari-status').textContent = message
  byId('cari-status').classList.toggle('error', failed)
}

const dictate = initDictate(setStatus)

function setBusy(busy) {
  if (busy) dictate.stop()
  for (const control of document.querySelectorAll('button, select, input, textarea')) control.disabled = busy
}

async function run(pending, work, done = '') {
  setBusy(true)
  setStatus(pending)
  try {
    await work()
    setStatus(typeof done === 'function' ? done() : done)
  } catch (error) {
    console.error('[cari] Request failed', error)
    setStatus(`${error.message.replace(/\.$/, '')}. Nothing was lost, you can try again.`, true)
  } finally {
    setBusy(false)
  }
}

function showProvider(name) {
  byId('cari-provider').textContent =
    name === 'claude' ? 'AI: Claude (answers are sent to Anthropic)' : 'AI: local model'
}

function show(view) {
  current = view
  byId('cari-empty').hidden = true
  byId('cari-deal').hidden = false
  showProvider(view.provider)
  renderScorecard(byId('cari-scorecard'), view.score)
  dictate.stop()
  renderQuestion(view.next, view.score.elements)
  renderGaps(byId('cari-gaps'), view.gaps, reask)
  renderEvidence(byId('cari-evidence'), view.evidence)
  renderClose(byId('cari-close'), view.closed, { close: closeDeal, reopen: reopenDeal })
}

async function loadDeals(selected) {
  const { deals, provider } = await api.list()
  showProvider(provider)
  byId('cari-deals').replaceChildren(...deals.map(deal => {
    const option = element('option', `${deal.name} (${deal.framework.toUpperCase()})`)
    option.value = deal.id
    return option
  }))
  byId('cari-empty').hidden = deals.length > 0
  if (!deals.length) return
  const id = selected ?? deals[0].id
  byId('cari-deals').value = id
  show(await api.open(id))
}

function reask(criterionId) {
  run('Reopening the question…', async () => {
    show(await api.reask(current.deal.id, criterionId))
    byId('cari-answer').value = ''
    byId('cari-question').scrollIntoView({ block: 'center' })
  })
}

// The funnel result no longer matches once signed money changes, so clear it.
function changeClosed(pending, request, done) {
  run(pending, async () => {
    show(await request())
    byId('cari-funnel-result').replaceChildren()
  }, done)
}

function closeDeal(amount) {
  changeClosed('Closing the deal…', () => api.close(current.deal.id, amount), 'Deal marked closed.')
}

function reopenDeal() {
  changeClosed('Reopening the deal…', () => api.reopen(current.deal.id), 'Deal reopened.')
}

function submit(body, pending) {
  const before = current.score.total
  run(pending, async () => {
    show(await api.answer(current.deal.id, { criterionId: current.next.criterionId, ...body }))
    byId('cari-answer').value = ''
  }, () => {
    const dropped = current.unverified
      ? ` ${current.unverified} grade(s) not counted: the model's quote was not in your answer. Use “Re-ask me” to try again.`
      : ''
    const planned = current.planned
      ? ` ${current.planned} grade(s) not counted: a plan is not done yet. Use “Re-ask me” once it happens.`
      : ''
    return `Saved. Deal score ${before} → ${current.score.total}.${dropped}${planned}`
  })
}

byId('cari-answer-form').addEventListener('submit', event => {
  event.preventDefault()
  dictate.stop()
  submit({ answer: byId('cari-answer').value }, 'Grading your answer…')
})

byId('cari-skip').addEventListener('click', () => {
  dictate.stop()
  submit({ skip: true }, 'Skipping…')
})

byId('cari-new').addEventListener('submit', event => {
  event.preventDefault()
  run('Adding the deal…', async () => {
    const view = await api.create(byId('cari-name').value, byId('cari-framework').value)
    byId('cari-name').value = ''
    await loadDeals(view.deal.id)
  }, 'Deal added.')
})

byId('cari-deals').addEventListener('change', event => {
  byId('cari-answer').value = ''
  run('Loading…', async () => show(await api.open(event.target.value)))
})

initFunnel(run)
initQuiz(run)
initHelp()
initColdCall(run, {
  onSavedDeal: async id => {
    await loadDeals(id)
  }
})
run('Loading…', () => loadDeals())
