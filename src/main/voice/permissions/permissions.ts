import type { Session } from 'electron'
import { isOwnWindow } from './permissions.helpers'
import type { OwnPage, PermissionDetails } from './permissions.types'

/**
 * Lets the hub's own window use the microphone and nothing else. Electron grants every permission when no
 * handler is set, so both handlers deny by default: a request is granted only for `media` that asks for audio
 * alone, from the hub window's top frame on its own page. Video, other pages and other windows get no answer
 * but "no", and so does every other kind of permission.
 */
export function restrictPermissions(session: Session, own: OwnPage): void {
  session.setPermissionRequestHandler((contents, permission, callback, electronDetails) => {
    const details: PermissionDetails = electronDetails
    const { mediaTypes = [] } = details
    callback(
      permission === 'media' &&
        mediaTypes.length > 0 &&
        mediaTypes.every((type) => type === 'audio') &&
        isOwnWindow(contents.id, details, own)
    )
  })
  session.setPermissionCheckHandler((contents, permission, _origin, electronDetails) => {
    const details: PermissionDetails = electronDetails
    return permission === 'media' && details.mediaType === 'audio' && isOwnWindow(contents?.id, details, own)
  })
}
