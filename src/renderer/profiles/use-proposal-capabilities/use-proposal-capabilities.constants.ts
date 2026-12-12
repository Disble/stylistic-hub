import type { ImageAccess } from '../use-image-draft'

/** While the hub is asked whether images can go. */
export const CHECKING: ImageAccess = {
  allowed: false,
  reason: 'Checking whether the chosen model reads images…'
}

/** When the hub could not be asked, or did not say why not. */
export const UNKNOWN: ImageAccess = { allowed: false, reason: 'Pi cannot read images right now.' }
