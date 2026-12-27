import { useCallback, useMemo, useState } from 'react'
import type { ProfileDocument } from '../../../shared/bridge'
import { hasStoredChange } from '../profile-merge'
import { useConflictWatcher } from '../use-conflict-watcher'
import { useLatest } from '../use-latest'
import { useProfileLoad } from '../use-profile-load'
import { useProfileSave } from '../use-profile-save'
import { buildMerge, describeState } from './use-profile-document.helpers'
import type { ProfileDocumentState } from './use-profile-document.types'

/**
 * Loads one document's profile and holds its edits. While an analysis writes meanwhile (found on window
 * focus, every 30 seconds, or by a refused save) the edits and its text merge, nothing is lost, and the
 * user keeps the merge.
 */
export function useProfileDocument(
  id: string,
  onStored: (document: ProfileDocument) => void
): ProfileDocumentState {
  const [loaded, setLoaded] = useState<ProfileDocument>()
  const [text, setText] = useState('')
  const [saved, setSaved] = useState(false)
  const [newer, setNewer] = useState<ProfileDocument>()
  const snapshot = useLatest({ loaded, text, newer })

  const adopt = useCallback((document: ProfileDocument) => {
    setLoaded(document)
    setText(document.profile.markdown)
    setNewer(undefined)
  }, [])
  const onSaved = useCallback(
    (document: ProfileDocument, sent: string) => {
      setLoaded(document)
      // What the user typed while the save ran stays, as unsaved edits over the text just stored.
      setText((current) => (current === sent ? document.profile.markdown : current))
      setNewer(undefined)
      setSaved(true)
      onStored(document)
    },
    [onStored]
  )

  const offerNewer = useCallback((document: ProfileDocument) => {
    // A refused save and a check can both answer before React renders. Keep the newer offer in that batch.
    setNewer((current) =>
      current && !hasStoredChange(current.profile.updatedAt, document.profile.updatedAt) ? current : document
    )
  }, [])

  const loadError = useProfileLoad(id, adopt)
  useConflictWatcher(id, snapshot, adopt, offerNewer)
  const { save, saving, error: saveError } = useProfileSave(id, snapshot, onSaved, offerNewer)
  const merge = useMemo(() => buildMerge(loaded, newer, text), [loaded, newer, text])

  const keepBoth = useCallback(() => {
    if (!merge || !newer) return
    setText(merge.text)
    setLoaded(newer)
    setNewer(undefined)
  }, [merge, newer])
  const revert = useCallback(() => {
    const target = newer ?? loaded
    if (target) adopt(target)
    setSaved(false)
  }, [newer, loaded, adopt])
  const edit = useCallback((next: string) => {
    setText(next)
    setSaved(false)
  }, [])

  const state = describeState(loaded, newer, text, saved, [saveError, loadError])
  return { loaded, text, setText: edit, saving, merge, save, revert, keepBoth, ...state }
}
