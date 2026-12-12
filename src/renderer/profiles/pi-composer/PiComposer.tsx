import { Button } from '@fluentui/react-components'
import { Dismiss12Regular } from '@fluentui/react-icons'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { MAX_HEIGHT, useStyles } from './pi-composer.constants'
import type { PiComposerProps } from './pi-composer.types'

/** The box where the user types a request to Pi: it grows with the text, Enter sends and Shift+Enter breaks the line. */
export function PiComposer({ disabled, quote, onRemoveQuote, onSend }: PiComposerProps) {
  const styles = useStyles()
  const [draft, setDraft] = useState('')
  const box = useRef<HTMLTextAreaElement>(null)
  const empty = draft.trim() === ''

  // The box is as tall as its text, up to MAX_HEIGHT; past that it scrolls.
  useLayoutEffect(() => {
    const element = box.current
    if (!element) return
    element.style.height = 'auto'
    element.style.height = `${Math.min(element.scrollHeight, MAX_HEIGHT)}px`
    element.style.overflowY = element.scrollHeight > MAX_HEIGHT ? 'auto' : 'hidden'
  }, [draft])

  // Choosing "Ask Pi" in the editor brings the user here, ready to say what about it.
  useEffect(() => {
    if (quote) box.current?.focus()
  }, [quote])

  const send = () => {
    if (empty || disabled) return
    setDraft('')
    onSend(draft.trim())
  }

  return (
    <form
      className={styles.composer}
      onSubmit={(event) => {
        event.preventDefault()
        send()
      }}
    >
      {quote && (
        <div className={styles.quote}>
          <p className={styles.quoted}>{quote.text}</p>
          <Button
            appearance="subtle"
            size="small"
            className={styles.remove}
            icon={<Dismiss12Regular />}
            aria-label="Remove quote"
            onClick={onRemoveQuote}
          />
        </div>
      )}
      <div className={styles.row}>
        <textarea
          ref={box}
          rows={1}
          className={styles.message}
          aria-label="Message to Pi"
          placeholder="Ask Pi to change this profile…"
          value={draft}
          disabled={disabled}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return
            event.preventDefault()
            send()
          }}
        />
        {/* Like the design's, the button stays blue while the box is empty; pressing it then does nothing. */}
        <Button
          type="submit"
          appearance="primary"
          className={styles.send}
          disabled={disabled}
          aria-disabled={empty || undefined}
        >
          Send
        </Button>
      </div>
    </form>
  )
}
