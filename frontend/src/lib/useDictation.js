import { useEffect, useRef, useState } from 'react'
import api, { errorMessage } from './api.js'
import { stopReading } from './useReadAloud.js'

// Speech recognition is blocked in Brave and missing in Firefox, so we record and transcribe on the server
const supported = Boolean(navigator.mediaDevices?.getUserMedia && window.MediaRecorder)
const MAX_MINUTES = 5

const ERRORS = {
  NotAllowedError: 'Your browser blocked the microphone. Allow it in the address bar, or type your answer.',
  NotFoundError: 'No microphone was found. You can type your answer instead.',
  NotReadableError: 'Another app is using your microphone. Close it and try again, or type your answer.'
}

// status: idle, starting, recording or writing
// resend retries the last recording if it failed
export function useDictation({ onText, onError }) {
  const leaving = useRef(null)
  const recorder = useRef(null)
  const [status, setStatus] = useState('idle')
  const [unsent, setUnsent] = useState(null)
  const [stream, setStream] = useState(null)

  useEffect(() => {
    const controller = new AbortController()
    leaving.current = controller
    return () => controller.abort()
  }, [])

  const stop = () => {
    if (recorder.current?.state === 'recording') recorder.current.stop()
  }

  const send = async (recording) => {
    const { signal } = leaving.current
    setUnsent(null)
    setStatus('writing')
    try {
      const body = new FormData()
      body.append('audio', recording, 'answer')
      const { data } = await api.post('/mock/transcribe', body, { signal })
      if (data.data.text) onText(data.data.text)
      else onError('We didn’t hear anything. Check that the right microphone is on, then try again.')
    } catch (failure) {
      if (signal.aborted) return
      setUnsent(recording)
      onError(errorMessage(failure))
    }
    setStatus('idle')
  }

  const start = async () => {
    const { signal } = leaving.current
    stopReading()
    setUnsent(null)
    setStatus('starting')

    let microphone
    let session
    const release = () => microphone?.getTracks().forEach((track) => track.stop())
    try {
      microphone = await navigator.mediaDevices.getUserMedia({ audio: true })
      if (signal.aborted) return release()
      session = new MediaRecorder(microphone, { audioBitsPerSecond: 32_000 })
      session.start()
    } catch (failure) {
      release()
      if (signal.aborted) return undefined
      setStatus('idle')
      return onError(ERRORS[failure.name] || 'The microphone didn’t start. You can type your answer instead.')
    }

    const chunks = []
    const limit = setTimeout(() => {
      stop()
      onError(`Recordings stop after ${MAX_MINUTES} minutes. Press Speak to add more.`)
    }, MAX_MINUTES * 60_000)
    session.ondataavailable = ({ data }) => chunks.push(data)
    session.onstop = () => {
      clearTimeout(limit)
      release()
      // Firefox clears session.mimeType after stopping
      if (!signal.aborted) send(new Blob(chunks, { type: chunks[0]?.type }))
    }
    signal.addEventListener('abort', stop)
    recorder.current = session
    setStream(microphone)
    return setStatus('recording')
  }

  return { supported, status, stream, start, stop, resend: unsent && (() => send(unsent)) }
}
