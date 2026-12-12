import { Badge, Button, MessageBar, MessageBarBody } from '@fluentui/react-components'
import { PiReply } from '../pi-reply'
import { useStyles } from './pi-answer.constants'
import type { PiAnswerProps } from './pi-answer.types'

/** Pi's answer to the request, by where the exchange stands: reading, a proposal to keep or undo, kept, nothing to change, or an error. */
export function PiAnswer({ thread, onKeep, onUndo }: PiAnswerProps) {
  const styles = useStyles()
  switch (thread.status) {
    case 'asking':
      return <PiReply status>Reading the profile…</PiReply>
    case 'proposal':
      return (
        <PiReply text={thread.summary || 'I changed the profile. The changes are marked in the text.'}>
          <div className={styles.actions}>
            <Button size="small" appearance="primary" onClick={onKeep}>
              Keep
            </Button>
            <Button size="small" onClick={onUndo}>
              Undo
            </Button>
          </div>
        </PiReply>
      )
    case 'kept':
      return (
        <PiReply text={thread.summary || 'I changed the profile.'}>
          <Badge appearance="tint" color="success">
            Kept · {thread.changes} {thread.changes === 1 ? 'change' : 'changes'}
          </Badge>
        </PiReply>
      )
    case 'unchanged':
      return <PiReply text={thread.summary || 'I found nothing to change.'} />
    case 'error':
      return (
        <MessageBar intent="error">
          <MessageBarBody>{thread.error}</MessageBarBody>
        </MessageBar>
      )
    default:
      return null
  }
}
