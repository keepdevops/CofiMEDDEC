import { element } from './cari_scorecard.js'

const LEVELS = { 1: 'your belief', 2: 'customer evidence' }

function evidenceItem({ label, level, quote }) {
  const item = element('div', undefined, 'gap')
  item.append(
    element('strong', `${label}: ${level} (${LEVELS[level]})`),
    element('p', quote ? `“${quote}”` : 'No quote stored.', quote ? undefined : 'muted')
  )
  return item
}

export function renderEvidence(container, evidence) {
  const groups = Map.groupBy(evidence, item => item.element)
  const sections = [...groups].map(([name, items]) => {
    const section = element('details')
    section.open = true
    section.append(element('summary', `${name} (${items.length})`), ...items.map(evidenceItem))
    return section
  })
  container.replaceChildren(
    element('h2', 'Grades and the quotes behind them'),
    element('p', 'The quote is from your answer. Check that it really supports the grade.', 'muted'),
    ...(sections.length ? sections : [element('p', 'No grades yet.')])
  )
}
