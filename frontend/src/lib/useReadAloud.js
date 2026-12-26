import { useEffect, useState } from 'react'
import api, { errorMessage } from './api.js'

// Shared, so only one question is read at a time
let current = null

export const stopReading = () => current?.abort()

// Returns false if the browser has no voices (Brave and Chrome on Linux)
function readHere(text, signal, onStart) {
  const speech = window.speechSynthesis
  if (!speech?.getVoices().length) return Promise.resolve(false)
  return new Promise((resolve) => {
    const words = new SpeechSynthesisUtterance(text)
    words.onstart = onStart
    words.onend = () => resolve(true)
    words.onerror = () => resolve(false)
    // This also keeps a reference to words. Without it Chrome can garbage collect it and onend never fires.
    signal.addEventListener('abort', () => {
      words.onerror = null
      speech.cancel()
      resolve(true)
    })
    speech.speak(words)
  })
}

// Fallback: the server reads it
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

// status: idle, loading or reading
export function useReadAloud({ text, path, onError }) {
  const [status, setStatus] = useState('idle')

  // Some browsers load voices late, so ask for them early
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
      // With responseType blob the error message is a blob too
      const body = failure.response?.data
      if (body instanceof Blob) failure.response.data = await body.text().then(JSON.parse).catch(() => null)
      onError(errorMessage(failure))
    }
    if (!signal.aborted) setStatus('idle')
  }

  return { status, start, stop: stopReading }
}
