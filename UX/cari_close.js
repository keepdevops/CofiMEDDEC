import { element } from './cari_scorecard.js'

export function renderClose(container, closed, { close, reopen }) {
  if (closed) {
    const undo = element('button', 'Reopen')
    undo.type = 'button'
    undo.addEventListener('click', reopen)
    const text = `Closed with paperwork on ${closed.closedAt}: $${closed.amount.toLocaleString('en-US')}`
    container.replaceChildren(element('h2', 'Deal closed'), element('p', text, 'green'), undo)
    return
  }
  const form = element('form')
  form.noValidate = true
  const label = element('label', 'Deal value ($)')
  const input = element('input')
  Object.assign(input, { type: 'number', min: '1', step: '1', id: 'cari-amount' })
  label.append(input)
  form.append(label, element('button', 'Mark closed'))
  form.addEventListener('submit', event => {
    event.preventDefault()
    close(input.valueAsNumber)
  })
  container.replaceChildren(element('h2', 'Paperwork signed?'), form)
}
