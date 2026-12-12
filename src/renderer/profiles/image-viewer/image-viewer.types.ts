import type { PiImage } from '../image-prepare'

/** What the large view of a picture takes. */
export interface ImageViewerProps {
  /** The picture to show; nothing keeps the view closed. */
  image: PiImage | undefined
  onClose: () => void
}
