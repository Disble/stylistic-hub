import { useCallback, useEffect, useState } from 'react'
import { errorMessage } from '../../hub-state'
import { useShownSave } from '../../server-ready'
import type { StartAtLoginState } from './use-start-at-login.types'

/** Whether the hub starts with Windows: kept by the main process, so it needs no server; loaded once and saved on each toggle. */
export function useStartAtLogin(): StartAtLoginState {
  const [on, setOn] = useState(true)
  const [loadError, setLoadError] = useState<string | undefined>()
  const { saving, failure, save } = useShownSave(setOn)

  useEffect(() => {
    let current = true
    window.hub.startup.get().then(
      (saved) => current && setOn(saved),
      (reason: unknown) => current && setLoadError(errorMessage(reason))
    )
    return () => {
      current = false
    }
  }, [])

  const toggle = useCallback(
    (next: boolean) => save(on, next, () => window.hub.startup.set(next)),
    [on, save]
  )

  return { on, saving, error: failure ?? loadError, toggle }
}
