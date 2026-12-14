const byId = id => document.getElementById(id)

export function renderQuestion(next, elements) {
  const name = next && elements.find(e => e.id === next.elementId).name
  byId('cari-topic').textContent = next
    ? `${name} · ${next.label}${next.isFollowUp ? ' · follow-up' : ''}`
    : 'Interview complete'
  byId('cari-question').textContent = next
    ? next.question
    : 'Every criterion has been asked. Use “Re-ask me” on a gap when you learn more.'
  byId('cari-answer-form').hidden = !next
}
