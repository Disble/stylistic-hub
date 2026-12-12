import { Button, Input } from '@fluentui/react-components'
import { useState } from 'react'
import { useStyles } from './pi-composer.constants'
import type { PiComposerProps } from './pi-composer.types'

/** The box where the user types a request to Pi; Enter or Send sends it. */
export function PiComposer({ disabled, onSend }: PiComposerProps) {
  const styles = useStyles()
  const [draft, setDraft] = useState('')
  const empty = draft.trim() === ''

  return (
    <form
      className={styles.composer}
      onSubmit={(event) => {
        event.preventDefault()
        if (empty || disabled) return
        setDraft('')
        onSend(draft.trim())
      }}
    >
      <Input
        className={styles.input}
        aria-label="Message to Pi"
        placeholder="Ask Pi to change this profile…"
        value={draft}
        disabled={disabled}
        onChange={(_event, data) => setDraft(data.value)}
      />
      <Button type="submit" appearance="primary" disabled={disabled || empty}>
        Send
      </Button>
    </form>
  )
}
