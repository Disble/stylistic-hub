import { Button, mergeClasses } from '@fluentui/react-components'
import { Dismiss12Regular } from '@fluentui/react-icons'
import { AttachButton } from '../attach-button'
import { DraftNotes } from '../draft-notes'
import { PiImageStrip } from '../pi-image-strip'
import { useImageDraft } from '../use-image-draft'
import { useImageIntake } from '../use-image-intake'
import { useMessageBox } from '../use-message-box'
import { useVoiceInput } from '../use-voice-input'
import { VoiceButton } from '../voice-button'
import { VoiceStrip } from '../voice-strip'
import { NO_IMAGES, useStyles } from './pi-composer.constants'
import type { PiComposerProps } from './pi-composer.types'

/** The box where the user types a request to Pi: it grows with the text, Enter sends and Shift+Enter breaks the line. */
export function PiComposer({
  disabled,
  quote,
  images: access = NO_IMAGES,
  onRemoveQuote,
  onSend
}: PiComposerProps) {
  const styles = useStyles()
  const { draft, setDraft, box, insertTranscript } = useMessageBox(quote !== undefined)
  const pictures = useImageDraft(access)
  const intake = useImageIntake(pictures.add, disabled)
  // The transcript goes into the box, never sent from here.
  const voice = useVoiceInput({ onTranscript: insertTranscript })
  const empty = draft.trim() === ''

  const send = () => {
    // A picture still being resized would be left behind.
    if (empty || disabled || pictures.preparing > 0) return
    setDraft('')
    if (pictures.images.length > 0) onSend(draft.trim(), pictures.images)
    else onSend(draft.trim())
    pictures.clear()
  }

  return (
    <form
      className={mergeClasses(styles.composer, intake.dragging && styles.dragging)}
      onDragOver={intake.onDragOver}
      onDragLeave={intake.onDragLeave}
      onDrop={intake.onDrop}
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
      <PiImageStrip images={pictures.images} size="small" onRemove={pictures.remove} />
      <DraftNotes preparing={pictures.preparing} problem={pictures.problem} />
      <VoiceStrip input={voice} />
      <div className={styles.row}>
        <AttachButton access={access} disabled={disabled} onFiles={pictures.add} />
        <textarea
          ref={box}
          rows={1}
          className={styles.message}
          aria-label="Message to Pi"
          placeholder="Ask Pi to change this profile…"
          value={draft}
          disabled={disabled}
          onChange={(event) => setDraft(event.target.value)}
          onPaste={intake.onPaste}
          onKeyDown={(event) => {
            if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return
            event.preventDefault()
            send()
          }}
        />
        <VoiceButton phase={voice.phase} disabled={disabled} onToggle={voice.toggle} />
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
