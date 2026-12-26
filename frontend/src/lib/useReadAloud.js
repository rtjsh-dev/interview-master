import { useEffect, useState } from 'react'
import api, { errorMessage } from './api.js'

// Only one thing is read at a time, so what's being read lives here and not in a component
let current = null

/** Goes quiet, for example before the microphone starts. */
export const stopReading = () => current?.abort()

/** Reads with the browser's own voice. Resolves to false if it has none, as in Brave and Chrome on Linux. */
function readHere(text, signal, onStart) {
  const speech = window.speechSynthesis
  if (!speech?.getVoices().length) return Promise.resolve(false)
  return new Promise((resolve) => {
    const words = new SpeechSynthesisUtterance(text)
    words.onstart = onStart
    words.onend = () => resolve(true)
    words.onerror = () => resolve(false)
    // This also keeps `words` in memory. Chrome can drop it halfway, and then onend never comes.
    signal.addEventListener('abort', () => {
      words.onerror = null
      speech.cancel()
      resolve(true)
    })
    speech.speak(words)
  })
}

/** Plays the server's reading of the same words. */
async function playFrom(path, signal, onStart) {
  const { data } = await api.get(path, { responseType: 'blob', signal })
  const url = URL.createObjectURL(data)
  const audio = new Audio(url)
  try {
    await new Promise((resolve, reject) => {
      signal.addEventListener('abort', () => {
        audio.pause()
        resolve()
      })
      audio.onended = resolve
      audio.onerror = () => reject(audio.error)
      audio.play().then(onStart, reject)
    })
  } finally {
    URL.revokeObjectURL(url)
  }
}

/** Reads `text` out loud. `path` is where the server reads the same text. `status` is idle, loading or reading. */
export function useReadAloud({ text, path, onError }) {
  const [status, setStatus] = useState('idle')

  // A new question, or leaving the page. This also asks for the voices, which some browsers load late.
  useEffect(() => {
    window.speechSynthesis?.getVoices()
    return stopReading
  }, [path])

  const start = async () => {
    stopReading()
    const controller = new AbortController()
    const { signal } = controller
    current = controller
    signal.addEventListener('abort', () => setStatus('idle'))
    const onStart = () => { if (!signal.aborted) setStatus('reading') }

    setStatus('loading')
    try {
      if (!await readHere(text, signal, onStart)) await playFrom(path, signal, onStart)
    } catch (failure) {
      if (signal.aborted) return
      // The answer was meant to be sound, so the server's message arrives as a file too
      const body = failure.response?.data
      if (body instanceof Blob) failure.response.data = await body.text().then(JSON.parse).catch(() => null)
      onError(errorMessage(failure))
    }
    if (!signal.aborted) setStatus('idle')
  }

  return { status, start, stop: stopReading }
}
