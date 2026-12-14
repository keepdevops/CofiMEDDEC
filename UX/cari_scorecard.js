export function element(tag, text, className) {
  const node = document.createElement(tag)
  if (text !== undefined) node.textContent = text
  if (className) node.className = className
  return node
}

function scoreRow(name, { score, status }, className = 'row') {
  const row = element('div', undefined, `${className} ${status}`)
  const bar = element('progress')
  bar.max = 100
  bar.value = score
  bar.setAttribute('aria-label', name)
  row.append(element('span', name), element('strong', `${score} · ${status}`), bar)
  return row
}

export function renderScorecard(container, score) {
  container.replaceChildren(
    element('h2', 'Scorecard'),
    scoreRow('Deal score', { score: score.total, status: score.status }, 'row total'),
    ...score.elements.map(e => scoreRow(e.name, e))
  )
}

function gapItem(gap, onReask) {
  const item = element('div', undefined, 'gap')
  const button = element('button', 'Re-ask me')
  button.type = 'button'
  button.addEventListener('click', () => onReask(gap.criterionId))
  item.append(
    element('strong', `${gap.label}: ${gap.level === 1 ? 'your belief only' : 'unknown'}`),
    element('p', `Fix: ${gap.action}`),
    element('p', `Ask the customer: “${gap.ask}”`),
    button
  )
  return item
}

export function renderGaps(container, gaps, onReask) {
  const groups = Map.groupBy(gaps, gap => gap.element)
  const sections = [...groups].map(([name, items], index) => {
    const section = element('details')
    section.open = index === 0
    section.append(element('summary', `${name} (${items.length})`))
    if (items[0].tailored.length) {
      const list = element('ul')
      list.append(...items[0].tailored.map(q => element('li', q)))
      section.append(element('p', 'Suggested for this deal:', 'muted'), list)
    }
    section.append(...items.map(gap => gapItem(gap, onReask)))
    return section
  })
  container.replaceChildren(
    element('h2', 'Gaps and how to fix them'),
    ...(sections.length ? sections : [element('p', 'No gaps. Every criterion has customer evidence.')])
  )
}
