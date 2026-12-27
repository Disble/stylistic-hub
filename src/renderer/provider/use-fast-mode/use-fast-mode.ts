import { useCallback, useEffect, useRef, useState } from 'react'
import type { FastModeState } from '../../../shared/bridge'
import { useServerLoad, useShownSave } from '../../server-ready'
import type { FastMode } from './use-fast-mode.types'

/**
 * The fast-mode switch of the hub server: loaded once the server runs (it may still be starting when the
 * screen opens), loaded again when `model` changes (support depends on it), saved on each toggle and put
 * back when the save fails. An answer that a save overtook is asked for again, so it never undoes the toggle.
 */
export function useFastMode(model: string | undefined): FastMode {
  const [state, setState] = useState<FastModeState | undefined>()
  const { saving, failure, save } = useShownSave(setState)
  const lastSave = useRef<Promise<void>>(undefined)
  const load = useServerLoad(
    useCallback(async () => {
      for (;;) {
        const asked = lastSave.current
        await asked
        const answer = await window.hub.provider.getFastMode()
        if (lastSave.current === asked) return answer
      }
    }, []),
    setState
  )
  const { retry } = load
  const asked = useRef(model)
  // What the server supports depends on the model, so a model that changed is asked about again.
  useEffect(() => {
    if (asked.current === model) return
    asked.current = model
    retry()
  }, [model, retry])

  const toggle = useCallback(
    (enabled: boolean) => {
      lastSave.current = save(state, state && { ...state, enabled }, () =>
        window.hub.provider.setFastMode(enabled)
      )
      return lastSave.current
    },
    [state, save]
  )

  return { state, saving, error: failure ?? load.error, toggle }
}
