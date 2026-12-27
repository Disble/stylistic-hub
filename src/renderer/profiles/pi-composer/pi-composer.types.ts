import type { PiImage } from '../image-prepare'
import type { ImageAccess } from '../use-image-draft'
import type { PiQuote } from '../use-pi-thread'

/** What the composer takes. */
export interface PiComposerProps {
  disabled: boolean
  active?: { request: string; images: PiImage[] }
  onCancel?: () => void
  /** The part of the profile the next message is about; shown above the message box. */
  quote: PiQuote | undefined
  /** Whether pictures can be attached, and why not when they cannot; without it, they cannot. */
  images?: ImageAccess
  onRemoveQuote: () => void
  /** Sends the message; the pictures come only when the writer attached some. */
  onSend: (request: string, images?: PiImage[]) => void
}
