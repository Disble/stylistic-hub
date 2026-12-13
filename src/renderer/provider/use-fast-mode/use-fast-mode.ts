import { useCallback, useEffect, useRef, useState } from 'react'
import type { FastModeState } from '../../../shared/bridge'
import { errorMessage } from '../../hub-state'
import { useServerLoad } from '../../server-ready'
import type { FastMode } from './use-fast-mode.types'

/**
 * The fast-mode switch of the hub server: loaded once the server runs (it may still be starting when the
 * screen opens), loaded again when `model` changes (support depends on it), saved on each toggle and put
 * back when the save fails.
 */
export function useFastMode(model: string | undefined): FastMode {
  const [state, setState] = useState<FastModeState | undefined>()
  const [saving, setSaving] = useState(false)
  const [failure, setFailure] = useState<string | undefined>()
  const load = useServerLoad(
    useCallback(() => window.hub.provider.getFastMode(), []),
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
    async (enabled: boolean) => {
      const before = state
      setFailure(undefined)
      setState(before && { ...before, enabled })
      setSaving(true)
      try {
        setState(await window.hub.provider.setFastMode(enabled))
      } catch (reason) {
        setState(before)
        setFailure(errorMessage(reason))
      } finally {
        setSaving(false)
      }
    },
    [state]
  )

  return { state, saving, error: failure ?? load.error, toggle }
}
