import type { RefObject } from 'react'

/** The composer's text and its box. */
export interface MessageBox {
  draft: string
  setDraft: (draft: string) => void
  box: RefObject<HTMLTextAreaElement | null>
  /** Puts `text` where the caret is, or was when the microphone was pressed, and leaves the caret after it. */
  insertTranscript: (text: string) => void
}
