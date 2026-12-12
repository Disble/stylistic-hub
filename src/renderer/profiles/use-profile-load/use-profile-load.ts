import { useEffect, useState } from 'react'
import type { ProfileDocument } from '../../../shared/bridge'
import { errorMessage } from '../../hub-state'

/** Loads a document's profile once and hands it to `onLoaded`; returns the message of a failed load. */
export function useProfileLoad(
  id: string,
  onLoaded: (document: ProfileDocument) => void
): string | undefined {
  const [error, setError] = useState<string>()

  useEffect(() => {
    let live = true
    window.hub.profiles
      .get(id)
      .then((document) => live && onLoaded(document))
      .catch((reason: unknown) => live && setError(errorMessage(reason)))
    return () => {
      live = false
    }
  }, [id, onLoaded])

  return error
}
