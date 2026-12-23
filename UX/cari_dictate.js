const byId = id => document.getElementById(id)

export function withDictation(base, spoken, max = 4000) {
  const said = spoken.replace(/\s+/g, ' ').trim()
  const kept = base.replace(/\s+$/, '')
  const text = !said ? kept : kept ? `${kept} ${said}` : said
  return text.slice(0, max)
}

export function transcriptOf(results) {
  let spoken = ''
  for (const result of results) spoken += result[0]?.transcript ?? ''
  return spoken
}

export function initDictate(setStatus) {
  const button = byId('cari-dictate')
  const box = byId('cari-answer')
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
  let recognition = null
  let listening = false
  let base = ''

  const showIdle = () => {
    button.textContent = 'Speak'
    button.setAttribute('aria-pressed', 'false')
    button.classList.remove('listening')
  }

  const stop = () => {
    listening = false
    if (recognition) {
      recognition.onresult = null
      recognition.onerror = null
      recognition.onend = null
      recognition.stop()
      recognition = null
    }
    showIdle()
  }

  if (!SpeechRecognition) {
    button.addEventListener('click', () => {
      setStatus('This browser cannot turn speech into text. Type the answer instead.', true)
    })
    return { stop }
  }

  const listen = () => {
    recognition = new SpeechRecognition()
    recognition.continuous = true
    recognition.interimResults = true
    recognition.lang = navigator.language || 'en-US'
    recognition.onresult = event => {
      box.value = withDictation(base, transcriptOf(event.results), box.maxLength)
    }
    recognition.onerror = event => {
      if (event.error === 'aborted' || event.error === 'no-speech') return
      stop()
      const message = event.error === 'not-allowed'
        ? 'Microphone permission was denied. Type the answer instead.'
        : 'Speech input failed. Type the answer, or try Speak again.'
      setStatus(message, true)
    }
    recognition.onend = () => {
      if (!listening) return
      base = box.value
      try {
        recognition.start()
      } catch {
        stop()
      }
    }
    recognition.start()
  }

  button.addEventListener('click', () => {
    if (listening) {
      stop()
      setStatus('Speech stopped. Edit the answer, then submit.')
      return
    }
    base = box.value
    listening = true
    button.textContent = 'Stop'
    button.setAttribute('aria-pressed', 'true')
    button.classList.add('listening')
    setStatus('Listening. Speech goes to the browser speech service. Click Stop when you are done.')
    try {
      listen()
    } catch {
      stop()
      setStatus('Speech input failed. Type the answer, or try Speak again.', true)
    }
  })

  return { stop }
}
