import { useCallback, useState } from 'react'
import { errorMessage } from '../hub-state'

/**
 * A save shown before the server answers: `shown` is set at once, what the server stored replaces it, and a save
 * that fails puts `before` back and reports why.
 */
export function useShownSave<T>(setValue: (value: T) => void) {
  const [saving, setSaving] = useState(false)
  const [failure, setFailure] = useState<string | undefined>()

  const save = useCallback(
    async (before: T, shown: T, send: () => Promise<T>) => {
      setFailure(undefined)
      setValue(shown)
      setSaving(true)
      try {
        setValue(await send())
      } catch (reason) {
        setValue(before)
        setFailure(errorMessage(reason))
      } finally {
        setSaving(false)
      }
    },
    [setValue]
  )

  return { saving, failure, save }
}
