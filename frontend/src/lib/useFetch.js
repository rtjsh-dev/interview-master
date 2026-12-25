import { useCallback, useEffect, useState } from 'react'
import api, { errorMessage } from './api.js'

const EMPTY = { path: null, data: null, error: null }

/** Loads `path` and keeps its `data`. `setData` applies local changes without refetching. */
export function useFetch(path) {
  const [state, setState] = useState(EMPTY)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let current = true
    api.get(path)
      .then((response) => current && setState({ path, data: response.data.data, error: null }))
      .catch((error) => current && setState({ path, data: null, error: errorMessage(error) }))
    return () => { current = false }
  }, [path, attempt])

  const reload = useCallback(() => {
    setState(EMPTY)
    setAttempt((count) => count + 1)
  }, [])

  const setData = useCallback((update) => {
    setState((previous) => ({
      ...previous,
      data: typeof update === 'function' ? update(previous.data) : update
    }))
  }, [])

  const settled = state.path === path
  return {
    data: settled ? state.data : null,
    error: settled ? state.error : null,
    loading: !settled,
    reload,
    setData
  }
}
