import type { ImageAccess } from '../use-image-draft'

/** What the paperclip takes. */
export interface AttachButtonProps {
  access: ImageAccess
  disabled: boolean | undefined
  /** The files the user chose. */
  onFiles: (files: File[]) => void
}
