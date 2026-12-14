import { api } from './cari_api.js'
import { element } from './cari_scorecard.js'

const byId = id => document.getElementById(id)
const money = value => `$${value.toLocaleString('en-US')}`

function counted({ qualified, total, funnel }) {
  if (!total) return 'You have no saved deals to count yet.'
  const more = Math.max(funnel - qualified, 0)
  return `Qualified deals in your list: ${qualified} of ${total}. You need ${more.toLocaleString('en-US')} more. ` +
    'A deal qualifies when the customer has confirmed the key facts for its framework. See the README.'
}

function show(plan) {
  byId('cari-funnel-result').replaceChildren(
    element('p', `Quarter quota: ${money(plan.quarterQuota)}`),
    element('p', `Signed this quarter: ${money(plan.signed)}. Still to close: ${money(plan.remaining)}`),
    element('p', plan.remaining ? '' : 'Quarter quota already met.', 'green'),
    element('p', `Deals you need to close: ${plan.wins.toLocaleString('en-US')}`),
    element('p', `Deals needed in the funnel: ${plan.funnel.toLocaleString('en-US')}`, 'total'),
    element('p', counted(plan))
  )
}

// A blank field reads as NaN, which is sent as null so the server can say what is missing.
export function initFunnel(run) {
  byId('cari-funnel-form').addEventListener('submit', event => {
    event.preventDefault()
    byId('cari-funnel-result').replaceChildren()
    run('Working it out…', async () => show(await api.funnel({
      monthlyQuota: byId('cari-quota').valueAsNumber,
      dealSize: byId('cari-size').valueAsNumber,
      winRate: byId('cari-rate').valueAsNumber
    })))
  })
}
