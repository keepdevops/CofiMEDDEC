import { api } from './cari_api.js'
import { element } from './cari_scorecard.js'

const byId = id => document.getElementById(id)
const number = value => value.toLocaleString('en-US')
let problem = null

function ask(next) {
  problem = next
  byId('cari-quiz-problem').textContent =
    `Your quota is $${number(next.monthlyQuota)} a month, the average deal is $${number(next.dealSize)} ` +
    `and you win ${next.winRate}% of deals. How many deals must be in the funnel to make the quarter?`
  byId('cari-quiz-answer').value = ''
  byId('cari-quiz-result').replaceChildren()
  byId('cari-quiz-form').hidden = false
}

function mark(result) {
  const verdict = result.correct ? 'Correct.' : `Not quite. The answer is ${number(result.funnel)}.`
  const lines = [
    element('p', verdict, result.correct ? 'green' : 'red'),
    element('p', `Quarter quota: 3 × $${number(problem.monthlyQuota)} = $${number(result.quarterQuota)}`),
    element('p', `Deals to close: $${number(result.quarterQuota)} ÷ $${number(problem.dealSize)}, rounded up = ${number(result.wins)}`),
    element('p', `Funnel: ${number(result.wins)} ÷ ${problem.winRate}%, rounded up = ${number(result.funnel)}`)
  ]
  if (result.roundedOnce) lines.push(element('p', 'You rounded only at the end. Round up the deals to close first.'))
  byId('cari-quiz-result').replaceChildren(...lines)
}

export function initQuiz(run) {
  byId('cari-quiz-new').addEventListener('click', () => {
    run('Making a problem…', async () => ask(await api.quiz()))
  })
  byId('cari-quiz-form').addEventListener('submit', event => {
    event.preventDefault()
    byId('cari-quiz-result').replaceChildren()
    run('Checking…', async () => mark(await api.checkQuiz({ ...problem, answer: byId('cari-quiz-answer').valueAsNumber })))
  })
}
