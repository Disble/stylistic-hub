import { MessageBar, MessageBarBody } from '@fluentui/react-components'
import { PiActions } from '../pi-actions'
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
          {onKeep && onUndo && <PiActions onKeep={onKeep} onUndo={onUndo} />}
        </PiReply>
      )
    case 'replaced':
      return <PiReply text={thread.summary || 'I changed the profile. The changes are marked in the text.'} />
    case 'kept':
      return (
        <PiReply text={thread.summary || 'I changed the profile.'}>
          <span className={styles.kept}>
            Kept · {thread.changes} {thread.changes === 1 ? 'change' : 'changes'}
          </span>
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
