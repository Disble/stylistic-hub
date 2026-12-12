import { useState, type ClipboardEvent } from 'react'
import { carriesFiles } from './use-image-intake.helpers'
import type { ImageIntake } from './use-image-intake.types'

/**
 * How pictures reach the composer besides the attach button: dropped on the form, or pasted into the box with no text
 * beside them. While Pi is working (`disabled`) they are taken from the event and ignored.
 */
export function useImageIntake(add: (files: File[]) => void, disabled: boolean | undefined): ImageIntake {
  const [dragging, setDragging] = useState(false)
  return {
    dragging,
    onDragOver: (event) => {
      if (!carriesFiles(event)) return
      event.preventDefault()
      setDragging(true)
    },
    onDragLeave: (event) => {
      if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false)
    },
    onDrop: (event) => {
      if (!carriesFiles(event)) return
      event.preventDefault()
      setDragging(false)
      if (!disabled) add([...event.dataTransfer.files])
    },
    onPaste: (event: ClipboardEvent<HTMLTextAreaElement>) => {
      const files = [...event.clipboardData.files].filter((file) => file.type.startsWith('image/'))
      if (files.length === 0 || event.clipboardData.getData('text/plain') !== '') return
      event.preventDefault()
      if (!disabled) add(files)
    }
  }
}
