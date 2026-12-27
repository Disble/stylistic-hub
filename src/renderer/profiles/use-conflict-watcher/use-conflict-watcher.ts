import { useCallback, useEffect, useRef, type RefObject } from 'react'
import type { ProfileDocument } from '../../../shared/bridge'
import { hasStoredChange } from '../profile-merge'
import { CHECK_INTERVAL_MS } from './use-conflict-watcher.constants'
import type { ProfileSnapshot } from './use-conflict-watcher.types'

/**
 * Looks for a profile written since the editor loaded it, on window focus and every 30 seconds. With no
 * unsaved edits the new document replaces the loaded one (`onReload`); with edits it is handed to
 * `onNewer` so the two can be merged. An answer older than the loaded document, or than one a later check already
 * found, is dropped: its read started before the text now in the editor was stored.
 */
export function useConflictWatcher(
  id: string,
  snapshot: RefObject<ProfileSnapshot>,
  onReload: (document: ProfileDocument) => void,
  onNewer: (document: ProfileDocument) => void
): void {
  const newest = useRef<string | null>(null)

  const check = useCallback(() => {
    window.hub.profiles
      .get(id)
      .then((fresh) => {
        const { loaded, text, newer } = snapshot.current
        const { updatedAt } = fresh.profile
        if (!loaded || !hasStoredChange(loaded.profile.updatedAt, updatedAt)) return
        // Don't replace a newer version we learned from another check or a refused save.
        if (
          hasStoredChange(updatedAt, newest.current) ||
          hasStoredChange(updatedAt, newer?.profile.updatedAt ?? null)
        )
          return
        newest.current = updatedAt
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
