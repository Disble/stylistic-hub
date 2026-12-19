import type { Session } from 'electron'
import { CLIPBOARD_WRITE } from './permissions.constants'
import { isOwnWindow } from './permissions.helpers'
import type { OwnPage, PermissionDetails } from './permissions.types'

/**
 * Lets the hub's own window use the microphone and write to the clipboard, and nothing else. Electron grants
 * every permission when no handler is set, so both handlers deny by default: a request is granted only from the
 * hub window's top frame on its own page, for `media` that asks for audio alone or for a clipboard write (its
 * Copy buttons). Video, reading the clipboard, other pages and other windows get no answer but "no", and so
 * does every other kind of permission.
 */
export function restrictPermissions(session: Session, own: OwnPage): void {
  session.setPermissionRequestHandler((contents, permission, callback, electronDetails) => {
    const details: PermissionDetails = electronDetails
    const { mediaTypes = [] } = details
    const audio =
      permission === 'media' && mediaTypes.length > 0 && mediaTypes.every((type) => type === 'audio')
    callback((audio || permission === CLIPBOARD_WRITE) && isOwnWindow(contents.id, details, own))
  })
  session.setPermissionCheckHandler((contents, permission, _origin, electronDetails) => {
    const details: PermissionDetails = electronDetails
    const audio = permission === 'media' && details.mediaType === 'audio'
    return (audio || permission === CLIPBOARD_WRITE) && isOwnWindow(contents?.id, details, own)
  })
}
