import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { MAX_HEIGHT } from '../pi-composer/pi-composer.constants'
import { insertAtCaret } from '../pi-composer/pi-composer.helpers'
import type { MessageBox } from './use-message-box.types'

/**
 * The composer's text: the draft, the box that is as tall as its text (up to MAX_HEIGHT, then it scrolls), the focus
 * when a quote arrives and the caret after a transcript is put in.
 */
export function useMessageBox(hasQuote: boolean): MessageBox {
  const [draft, setDraft] = useState('')
  const box = useRef<HTMLTextAreaElement>(null)
  /** Where the caret goes once a transcript is in the box. */
  const caret = useRef<number>(undefined)

  useLayoutEffect(() => {
    const element = box.current
    if (!element) return
    element.style.height = 'auto'
    element.style.height = `${Math.min(element.scrollHeight, MAX_HEIGHT)}px`
    element.style.overflowY = element.scrollHeight > MAX_HEIGHT ? 'auto' : 'hidden'
  }, [draft])

  useLayoutEffect(() => {
    const element = box.current
    if (caret.current === undefined || !element) return
    element.focus()
    element.setSelectionRange(caret.current, caret.current)
    caret.current = undefined
  }, [draft])

  // Choosing "Ask Pi" in the editor brings the user here, ready to say what about it.
  useEffect(() => {
    if (hasQuote) box.current?.focus()
  }, [hasQuote])

  return {
    draft,
    setDraft,
    box,
    // The transcript goes where the caret was when the microphone was pressed.
    insertTranscript: (text) => {
      const element = box.current
      const start = element?.selectionStart ?? draft.length
      const inserted = insertAtCaret(draft, start, element?.selectionEnd ?? start, text)
      caret.current = inserted.caret
      setDraft(inserted.value)
    }
  }
}
