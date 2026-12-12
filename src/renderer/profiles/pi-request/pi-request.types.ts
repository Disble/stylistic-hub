import type { PiImage } from '../image-prepare'

/** What a request bubble takes. */
export interface PiRequestProps {
  request: string
  /** The part of the profile the request is about. */
  quote?: string | undefined
  /** The pictures sent with it. */
  images?: PiImage[]
}
