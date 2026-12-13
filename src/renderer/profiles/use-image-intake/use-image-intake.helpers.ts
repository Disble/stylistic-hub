import type { DragEvent } from 'react'

/** Whether the drag carries files, which is all the composer takes. */
export function carriesFiles(event: DragEvent): boolean {
  return event.dataTransfer.types.includes('Files')
}
