import { useState } from 'react'
import { errorMessage, useWordStatus } from '../../hub-state'

/** Adds Stylistic to Word, repairs it or removes it, and re-reads Word's status whatever the outcome. */
export function useWordConnection() {
  const { status, refresh } = useWordStatus()
  const [busy, setBusy] = useState<'connect' | 'disconnect' | undefined>()
  const [error, setError] = useState<string | undefined>()

  /** Runs one action, then reads Word's status again whatever the outcome. */
  const run = (kind: 'connect' | 'disconnect') => {
    setBusy(kind)
    setError(undefined)
    window.hub.word[kind]()
      .catch((reason: unknown) => setError(errorMessage(reason)))
      .finally(() => {
        setBusy(undefined)
        refresh()
      })
  }

  return { status, busy, error, run }
}
