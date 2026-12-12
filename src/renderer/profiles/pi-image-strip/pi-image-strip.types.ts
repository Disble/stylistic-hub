import type { PiImage } from '../image-prepare'

/** What the strip of thumbnails takes. */
export interface PiImageStripProps {
  images: PiImage[]
  /** `small` above the composer, `large` in the conversation. */
  size: 'small' | 'large'
  /** Shows a remove control on each thumbnail, as before a message is sent. */
  onRemove?: (id: string) => void
}
