import { useCallback, useEffect, useState } from 'react'
import { errorMessage } from '../../hub-state'
import type { ExaKeyState } from './use-exa-key.types'

/** The author's optional Exa key: kept by the main process, so it needs no server; the value never comes back. */
export function useExaKey(): ExaKeyState {
  const [saved, setSaved] = useState(false)
  const [replacing, setReplacing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [removing, setRemoving] = useState(false)
  const [error, setError] = useState<string | undefined>()

  useEffect(() => {
    let current = true
    window.hub.exaKey.saved().then(
      (isSaved) => current && setSaved(isSaved),
      (reason: unknown) => current && setError(errorMessage(reason))
    )
    return () => {
      current = false
    }
  }, [])

  const save = useCallback(async (key: string) => {
    setError(undefined)
    setSaving(true)
    try {
      await window.hub.exaKey.save(key)
      setSaved(true)
      setReplacing(false)
      return true
    } catch (reason) {
      setError(errorMessage(reason))
      return false
    } finally {
      setSaving(false)
    }
  }, [])

  const remove = useCallback(async () => {
    setError(undefined)
    setRemoving(true)
    try {
      await window.hub.exaKey.remove()
      setSaved(false)
      setReplacing(false)
    } catch (reason) {
      setError(errorMessage(reason))
    } finally {
      setRemoving(false)
    }
  }, [])

  const beginReplace = useCallback(() => {
    setError(undefined)
    setReplacing(true)
  }, [])

  const cancelReplace = useCallback(() => {
    setError(undefined)
    setReplacing(false)
  }, [])

  return { saved, replacing, saving, removing, error, save, remove, beginReplace, cancelReplace }
}
