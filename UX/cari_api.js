async function request(path, body) {
  const response = await fetch(path, body === undefined
    ? undefined
    : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
  const data = await response.json()
  if (!response.ok) throw new Error(data.error)
  return data
}

export const api = {
  funnel: inputs => request('/api/funnel', inputs),
  quiz: () => request('/api/quiz', {}),
  checkQuiz: body => request('/api/quiz/check', body),
  close: (id, amount) => request(`/api/deals/${id}/close`, { amount }),
  reopen: id => request(`/api/deals/${id}/reopen`, {}),
  help: () => request('/api/help'),
  list: () => request('/api/deals'),
  create: (name, framework) => request('/api/deals', { name, framework }),
  open: id => request(`/api/deals/${id}`),
  answer: (id, body) => request(`/api/deals/${id}/answers`, body),
  reask: (id, criterionId) => request(`/api/deals/${id}/reask`, { criterionId })
}
