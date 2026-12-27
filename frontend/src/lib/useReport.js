import { useCallback } from 'react'
import { useToast } from '../ui/toast.js'
import api, { errorMessage } from './api.js'
import { useFetch } from './useFetch.js'

// Updates the page first and reloads the report if saving fails
export function useReport(reportId) {
  const path = `/interview/report/${reportId}`
  const { data: report, setData, reload, ...state } = useFetch(path)
  const toast = useToast()

  const save = useCallback(async (request) => {
    try {
      await request()
    } catch (failure) {
      toast(errorMessage(failure), 'error')
      reload()
    }
  }, [toast, reload])

  const saveQuestion = useCallback((type, index, changes) => {
    const field = `${type}Questions`
    setData((current) => ({
      ...current,
      [field]: current[field].map((item, position) => position === index ? { ...item, ...changes } : item)
    }))
    return save(() => api.patch(`${path}/question`, { type, index, ...changes }))
  }, [path, save, setData])

  const saveTask = useCallback((planIndex, taskIndex, done) => {
    setData((current) => ({
      ...current,
      preparationPlan: current.preparationPlan.map((day, position) => {
        if (position !== planIndex) return day
        const others = (day.doneTasks || []).filter((item) => item !== taskIndex)
        return { ...day, doneTasks: done ? [...others, taskIndex] : others }
      })
    }))
    return save(() => api.patch(`${path}/task`, { planIndex, taskIndex, done }))
  }, [path, save, setData])

  const saveDetails = useCallback((changes) => {
    setData((current) => ({ ...current, ...changes }))
    return save(async () => {
      const { data } = await api.patch(path, changes)
      // The server fills in some dates itself
      const { appliedDate, interviewTime } = data.data
      setData((current) => ({ ...current, appliedDate, interviewTime }))
    })
  }, [path, save, setData])

  return { ...state, report, setReport: setData, reload, saveQuestion, saveTask, saveDetails }
}
