import { useCallback, useState } from 'react'
import type { DeveloperSwitches } from '../../../shared/bridge'
import { useServerLoad, useShownSave } from '../../server-ready'
import { ALL_OFF } from './use-developer-switches.constants'
import type { DeveloperState } from './use-developer-switches.types'

/**
 * The developer switches kept by the hub server: loaded once it runs, saved on each toggle and put back when
 * the save fails. Held by the app, so the navigation and the Settings screen see the same switches.
 */
export function useDeveloperSwitches(): DeveloperState {
  const [switches, setSwitches] = useState<DeveloperSwitches>(ALL_OFF)
  const { saving, failure, save } = useShownSave(setSwitches)
  const load = useServerLoad(
    useCallback(() => window.hub.developer.get(), []),
    setSwitches
  )

  const toggle = useCallback(
    (name: keyof DeveloperSwitches, on: boolean) =>
      save(switches, { ...switches, [name]: on }, () => window.hub.developer.set({ [name]: on })),
    [switches, save]
  )

  return { switches, waiting: load.waiting, saving, error: failure ?? load.error, toggle }
}
