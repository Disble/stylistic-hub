import { useEffect, useState } from 'react'
import type { ImageAccess } from '../use-image-draft'
import { CHECKING, UNKNOWN } from './use-proposal-capabilities.constants'

/**
 * Whether the writer can attach images to a message to Pi: the hub server and the chosen model must both read
 * them. It is asked once when the panel opens; until the answer arrives, and if it never does, attaching is off
 * with the reason, never an error on the screen.
 */
export function useProposalCapabilities(): ImageAccess {
  const [access, setAccess] = useState<ImageAccess>(CHECKING)

  useEffect(() => {
    let live = true
    window.hub.profiles.capabilities().then(
      ({ images, imagesReason }) =>
        live && setAccess({ allowed: images, reason: imagesReason ?? UNKNOWN.reason }),
      () => live && setAccess(UNKNOWN)
    )
    return () => {
      live = false
    }
  }, [])

  return access
}
