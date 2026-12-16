import { api } from './cari_api.js'
import { element } from './cari_scorecard.js'

const byId = id => document.getElementById(id)

let scenarios = []
let lastStart = null
let session = null
let debrief = null

function roleLabel(role) {
  return ({
    gatekeeper: 'Gatekeeper',
    evaluator: 'Evaluator',
    champion: 'Champion',
    economic_buyer: 'Economic buyer',
    user: 'User',
    other: 'Other'
  })[role] || role
}

function selectedScenario() {
  return scenarios.find(s => s.id === byId('cari-cold-scenario').value)
}

function fillCharacters() {
  const scenario = selectedScenario()
  const select = byId('cari-cold-character')
  select.replaceChildren()
  if (!scenario) return
  for (const character of scenario.characters) {
    const option = element('option', `${character.name} — ${character.title} (${roleLabel(character.meddicRole)})`)
    option.value = character.id
    select.append(option)
  }
  select.value = scenario.defaultCharacterId
}

function showSetup(show) {
  byId('cari-cold-setup').hidden = !show
  byId('cari-cold-live').hidden = show
  byId('cari-cold-debrief').hidden = true
}

function renderTranscript(lines) {
  const box = byId('cari-cold-transcript')
  box.replaceChildren()
  for (const line of lines) {
    const row = element('div', '', 'cold-line')
    row.classList.add(line.role === 'seller' ? 'cold-seller' : 'cold-prospect')
    row.append(element('strong', line.speaker), document.createTextNode(` ${line.text}`))
    box.append(row)
  }
  box.scrollTop = box.scrollHeight
}

function renderLive(view) {
  session = view
  byId('cari-cold-who').textContent =
    `${view.character.name} · ${view.character.title} · ${roleLabel(view.character.meddicRole)}`
  byId('cari-cold-meta').textContent =
    `${view.scenarioTitle} · mood: ${view.mood} · turns ${view.userTurns}/${view.maxTurns}`
  renderTranscript(view.transcript)
  byId('cari-cold-line').value = ''
  byId('cari-cold-line').focus()
}

function meddicRows(notes) {
  return [
    ['Metrics', notes.metrics],
    ['Economic buyer', notes.economicBuyer],
    ['Decision criteria', notes.decisionCriteria],
    ['Decision process', notes.decisionProcess],
    ['Identify pain', notes.identifyPain],
    ['Champion', notes.champion],
    ['Timeline / next step', notes.timeline]
  ]
}

function renderDebrief(view) {
  debrief = view.debrief
  byId('cari-cold-debrief').hidden = false
  byId('cari-cold-live').hidden = true
  byId('cari-cold-setup').hidden = true
  byId('cari-cold-score').textContent = `${debrief.score} / 10`
  byId('cari-cold-reason').textContent = view.endReason || ''

  const well = byId('cari-cold-well')
  well.replaceChildren(...debrief.wentWell.map(item => element('li', item)))

  const fix = byId('cari-cold-fix')
  fix.replaceChildren()
  for (const item of debrief.fix) {
    const li = element('li')
    li.append(element('strong', item.issue), document.createTextNode(` — try: “${item.better}”`))
    fix.append(li)
  }

  const reached = byId('cari-cold-reached')
  reached.replaceChildren(
    ...debrief.reached.map(person =>
      element('li', `${person.name}, ${person.title} → ${roleLabel(person.meddicRole)}`)
    )
  )

  const meddic = byId('cari-cold-meddic')
  meddic.replaceChildren()
  for (const [label, value] of meddicRows(debrief.meddic)) {
    const row = element('div', '', 'cold-meddic-row')
    row.append(element('strong', label), element('p', value || '—'))
    meddic.append(row)
  }

  byId('cari-cold-deal-name').value = `${view.prospectCompany} (cold call)`
}

export function initColdCall(run, { onSavedDeal }) {
  byId('cari-mode').addEventListener('change', () => {
    const practice = byId('cari-mode').value === 'cold'
    byId('cari-coach').hidden = practice
    byId('cari-cold').hidden = !practice
    byId('cari-new').hidden = practice
    byId('cari-deals').hidden = practice
    if (practice && !scenarios.length) {
      run('Loading scenarios…', async () => {
        const data = await api.coldScenarios()
        scenarios = data.scenarios
        const mood = byId('cari-cold-mood')
        mood.replaceChildren(...data.moods.map(m => {
          const option = element('option', m === 'skeptical' ? 'Busy / skeptical' : m[0].toUpperCase() + m.slice(1))
          option.value = m
          return option
        }))
        mood.value = data.defaultMood
        const select = byId('cari-cold-scenario')
        select.replaceChildren(...scenarios.map(s => {
          const option = element('option', s.stub ? `${s.title} (stub)` : s.title)
          option.value = s.id
          return option
        }))
        fillCharacters()
      })
    }
  })

  byId('cari-cold-scenario').addEventListener('change', fillCharacters)

  byId('cari-cold-start').addEventListener('click', () => {
    const scenarioId = byId('cari-cold-scenario').value
    const characterId = byId('cari-cold-character').value
    const mood = byId('cari-cold-mood').value
    lastStart = { scenarioId, characterId, mood }
    run('Connecting the call…', async () => {
      const view = await api.coldStart(lastStart)
      showSetup(false)
      renderLive(view)
    }, 'You are on the call.')
  })

  byId('cari-cold-form').addEventListener('submit', event => {
    event.preventDefault()
    if (!session || session.ended) return
    const line = byId('cari-cold-line').value
    run('Prospect is responding…', async () => {
      const view = await api.coldReply(session.sessionId, line)
      renderLive(view)
      if (view.ended || view.hangup) {
        const ended = await api.coldEnd(session.sessionId)
        renderDebrief(ended)
      }
    })
  })

  byId('cari-cold-end').addEventListener('click', () => {
    if (!session) return
    run('Wrapping the call…', async () => {
      const ended = await api.coldEnd(session.sessionId)
      renderDebrief(ended)
    }, 'Debrief ready.')
  })

  byId('cari-cold-retry').addEventListener('click', () => {
    if (!lastStart) {
      showSetup(true)
      return
    }
    run('Redialing…', async () => {
      const view = await api.coldStart(lastStart)
      debrief = null
      showSetup(false)
      renderLive(view)
    }, 'Same scenario — new call.')
  })

  byId('cari-cold-again').addEventListener('click', () => {
    session = null
    debrief = null
    showSetup(true)
  })

  byId('cari-cold-save').addEventListener('click', () => {
    if (!debrief || !session) return
    run('Saving as a deal…', async () => {
      const view = await api.coldSaveDeal({
        dealName: byId('cari-cold-deal-name').value,
        prospectCompany: session.prospectCompany,
        scenarioTitle: session.scenarioTitle,
        meddic: debrief.meddic
      })
      byId('cari-mode').value = 'coach'
      byId('cari-mode').dispatchEvent(new Event('change'))
      await onSavedDeal(view.deal.id)
    }, 'Deal saved from the cold call.')
  })
}
