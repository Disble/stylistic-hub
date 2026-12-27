import type { PiImage } from '../image-prepare'

/** Whether the writer can attach images now, and when not, why. */
export interface ImageAccess {
  allowed: boolean
  /** In words for the writer; says why attaching is off. */
  reason: string
}

/** The pictures waiting to go with the next message. */
export interface ImageDraft {
  images: PiImage[]
  /** How many pictures are still being resized. */
  preparing: number
  /** Why the last attach did not work, in words; cleared by the next one. */
  problem: string | undefined
  /** Prepares and adds pictures, within the limit; with attaching off, only says why not. */
  add: (files: File[]) => void
  remove: (id: string) => void
  /** Empties the draft once the message is sent. */
  restore: (images: PiImage[]) => void
  clear: () => void
}
