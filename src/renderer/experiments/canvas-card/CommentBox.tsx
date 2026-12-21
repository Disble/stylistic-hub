import { Button, Input, mergeClasses } from '@fluentui/react-components'
import { useState } from 'react'
import { useStyles } from './canvas-card.constants'
import type { CommentBoxProps } from './canvas-card.types'

/**
 * The box under a card where the user writes one comment for the agent, which replaces the one before. It is not a
 * chat: the comment is stored on the card, the agent reads it with its `canvas` tool, and no reply comes back here.
 */
export function CommentBox({ title, comment, onSend, onCancel, inFlow }: CommentBoxProps) {
  const styles = useStyles()
  const [text, setText] = useState(comment ?? '')
  const ready = text.trim().length > 0
  const send = () => ready && onSend(text.trim())
  return (
    <div
      role="group"
      aria-label={`Comment on ${title}`}
      className={mergeClasses(styles.commentBox, inFlow && styles.commentBoxInFlow)}
    >
      <span>Comment on {title}</span>
      <Input
        aria-label="Comment"
        autoFocus
        value={text}
        onChange={(_e, data) => setText(data.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') send()
          if (event.key === 'Escape') onCancel()
        }}
      />
      <div className={styles.boxActions}>
        <Button appearance="primary" disabled={!ready} onClick={send}>
          Send to agent
        </Button>
        <Button onClick={onCancel}>Cancel</Button>
      </div>
    </div>
  )
}
