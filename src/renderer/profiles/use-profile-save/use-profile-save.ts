import { useCallback, useState, type RefObject } from 'react'
import type { ProfileDocument } from '../../../shared/bridge'
import { errorMessage } from '../../hub-state'
import type { ProfileSnapshot } from '../use-conflict-watcher'

/**
 * Saves the editor's text against the update time it loaded. `onSaved` gets the document written and the text
 * sent, which the user may have edited since; `onConflict` gets the stored one when an analysis wrote in between and nothing was saved.
 */
export function useProfileSave(
  id: string,
  snapshot: RefObject<ProfileSnapshot>,
  onSaved: (document: ProfileDocument, sent: string) => void,
  onConflict: (current: ProfileDocument) => void
): { save: () => void; saving: boolean; error: string | undefined } {
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string>()

  const save = useCallback(() => {
    const { loaded, text } = snapshot.current
    if (!loaded) return
    setSaving(true)
    setError(undefined)
    window.hub.profiles
      .save(id, text, loaded.profile.updatedAt)
      .then((result) =>
        result.status === 'saved' ? onSaved(result.document, text) : onConflict(result.current)
      )
      .catch((reason: unknown) => setError(errorMessage(reason)))
      .finally(() => setSaving(false))
  }, [id, snapshot, onSaved, onConflict])

  return { save, saving, error }
}
