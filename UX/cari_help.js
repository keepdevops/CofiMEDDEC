import { api } from './cari_api.js'
import { element } from './cari_scorecard.js'

function scriptItem(script) {
  const item = element('div', undefined, 'gap')
  item.append(
    element('strong', script.label),
    element('p', `Situation: ${script.situation}`),
    element('p', `You say: “${script.say}”`),
    element('p', `Listen for: ${script.listenFor}`),
    element('p', `If they dodge: “${script.dodge}”`),
    element('p', 'Then record: who told you, and their words.')
  )
  if (script.doneOnly) item.append(element('p', 'Record it only after it has happened. Write what was done, not what anyone plans to do: a quote such as “we need to…” scores nothing here.'))
  return item
}

function groupSection({ name, scripts }) {
  const section = element('details')
  section.append(element('summary', `${name} (${scripts.length})`), ...scripts.map(scriptItem))
  return section
}

function frameworkSection({ name, groups }) {
  const section = element('details')
  section.append(element('summary', `${name} call scripts`), ...groups.map(groupSection))
  return section
}

export function initHelp() {
  const panel = document.getElementById('cari-help')
  const status = document.getElementById('cari-help-status')
  const body = document.getElementById('cari-help-body')
  let requested = false

  // Not run() from the app: reading help must not disable the rest of the page.
  async function load() {
    if (!panel.open || requested) return
    requested = true
    status.className = 'muted'
    status.textContent = 'Loading scripts…'
    try {
      const { frameworks } = await api.help()
      body.replaceChildren(...frameworks.map(frameworkSection))
      status.textContent = ''
    } catch (error) {
      console.error('[cari] Help failed to load', error)
      requested = false
      status.className = 'red'
      status.textContent = `Could not load the scripts: ${error.message.replace(/\.$/, '')}. Close and reopen Help to try again.`
    }
  }

  panel.addEventListener('toggle', load)
}
