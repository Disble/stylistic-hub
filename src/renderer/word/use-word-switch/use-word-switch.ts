import { useState } from 'react'
import type { Library, WordStatus } from '../../../shared/bridge'
import { errorMessage, wordModule, wordModuleId } from '../../hub-state'

/**
 * Moving from the Word add-in installed here, which does not work with this Word, to the one that does. The
 * main process names the add-in that does not fit (`status.misfit`); the catalog says whether the other one is
 * offered. The switch is the Library's own install of the chosen module, then its uninstall of the other.
 */
export function useWordSwitch(status: WordStatus | undefined, library: Library | undefined) {
  const [switching, setSwitching] = useState(false)
  const [error, setError] = useState<string | undefined>()
  const misfit = status?.misfit
  const chosen = wordModuleId(status)

  const onSwitch = misfit
    ? () => {
        setSwitching(true)
        setError(undefined)
        window.hub.library
          .install(chosen)
          .then(() => window.hub.library.uninstall(misfit))
          .catch((reason: unknown) => setError(errorMessage(reason)))
          .finally(() => setSwitching(false))
      }
    : undefined

  return {
    /** An installed add-in does not work with this Word and the one that does is not installed yet. */
    shown: Boolean(misfit),
    /** The catalog offers the add-in for this Word, so the switch can be requested. */
    offered: Boolean(library?.catalog && wordModule(library, chosen)?.available),
    switching,
    error,
    onSwitch
  }
}
