import { useCallback, useEffect, type RefObject } from 'react'
import type { ProfileDocument } from '../../../shared/bridge'
import { hasStoredChange } from '../profile-merge'
import { CHECK_INTERVAL_MS } from './use-conflict-watcher.constants'
import type { ProfileSnapshot } from './use-conflict-watcher.types'

/**
 * Looks for a profile written since the editor loaded it, on window focus and every 30 seconds. With no
 * unsaved edits the new document replaces the loaded one (`onReload`); with edits it is handed to
 * `onNewer` so the two can be merged.
 */
export function useConflictWatcher(
  id: string,
  snapshot: RefObject<ProfileSnapshot>,
  onReload: (document: ProfileDocument) => void,
  onNewer: (document: ProfileDocument) => void
): void {
  const check = useCallback(() => {
    window.hub.profiles
      .get(id)
      .then((fresh) => {
        const { loaded, text } = snapshot.current
        if (!loaded || !hasStoredChange(loaded.profile.updatedAt, fresh.profile.updatedAt)) return
        if (text === loaded.profile.markdown) onReload(fresh)
        else onNewer(fresh)
      })
      .catch(() => undefined)
  }, [id, snapshot, onReload, onNewer])

  useEffect(() => {
    window.addEventListener('focus', check)
    const timer = setInterval(check, CHECK_INTERVAL_MS)
    return () => {
      window.removeEventListener('focus', check)
      clearInterval(timer)
    }
  }, [check])
}
