import type { ClipboardEvent, DragEvent } from 'react'

/** What the composer wires to receive dropped and pasted pictures. */
export interface ImageIntake {
  /** A file is being dragged over the form. */
  dragging: boolean
  onDragOver: (event: DragEvent<HTMLFormElement>) => void
  onDragLeave: (event: DragEvent<HTMLFormElement>) => void
  onDrop: (event: DragEvent<HTMLFormElement>) => void
  onPaste: (event: ClipboardEvent<HTMLTextAreaElement>) => void
}
