import type { OwnPage, PermissionDetails } from './permissions.types'

/** True when `requestingUrl` is the hub's own page: the same origin for a server, the same file for `file:`. */
function isOwnPage(requestingUrl: string | undefined, own: OwnPage): boolean {
  if (!requestingUrl) return false
  try {
    const asking = new URL(requestingUrl)
    const page = new URL(own.url)
    if (page.protocol === 'file:') return asking.protocol === 'file:' && asking.pathname === page.pathname
    return asking.origin === page.origin
  } catch {
    return false
  }
}

/** True when the one asking is the hub window's own page, in its top frame. */
export function isOwnWindow(
  contentsId: number | undefined,
  details: PermissionDetails,
  own: OwnPage
): boolean {
  return (
    contentsId === own.contentsId && details.isMainFrame === true && isOwnPage(details.requestingUrl, own)
  )
}
