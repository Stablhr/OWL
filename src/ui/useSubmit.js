import { useRef, useState } from 'react'
import { react } from '../owl/diggy.js'
import { messageFor } from './messages.js'

// Runs one save at a time, so a double tap cannot save twice.
export function useSubmit() {
  const busy = useRef(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  async function submit(action) {
    if (busy.current) return false
    busy.current = true
    setSaving(true)
    setError(null)
    try {
      await action()
      return true
    } catch (e) {
      if (!e.code || typeof e.code !== 'string') console.error(e)
      setError(messageFor(e.code))
      react('oops')
      return false
    } finally {
      busy.current = false
      setSaving(false)
    }
  }
  return { submit, saving, error, setError }
}
