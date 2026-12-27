import { MessageBar, MessageBarBody } from '@fluentui/react-components'
import { PiActions } from '../pi-actions'
import { PiReply } from '../pi-reply'
import { PiStages } from '../pi-stages'
import { useStyles } from './pi-answer.constants'
import type { PiAnswerProps } from './pi-answer.types'

/** Pi's answer to the request, by where the exchange stands: reading, a proposal to keep or undo, kept, undone, nothing to change, or an error. */
export function PiAnswer({ thread, onKeep, onUndo }: PiAnswerProps) {
  const styles = useStyles()
  /** What Pi did before it answered, when it reported any stage. */
  const done =
    thread.stages.length > 0 ? (
      <PiStages working={false} stages={thread.stages} thinking={thread.thinking} />
    ) : undefined
  switch (thread.status) {
    case 'asking':
      return (
        <PiReply status activity={<PiStages working stages={thread.stages} thinking={thread.thinking} />} />
      )
    case 'proposal':
      return (
        <PiReply
          text={thread.summary || 'I changed the profile. The changes are marked in the text.'}
          activity={done}
        >
          {onKeep && onUndo && <PiActions onKeep={onKeep} onUndo={onUndo} />}
        </PiReply>
      )
    case 'replaced':
      return (
        <PiReply
          text={thread.summary || 'I changed the profile. The changes are marked in the text.'}
          activity={done}
        />
      )
    case 'kept':
      return (
        <PiReply text={thread.summary || 'I changed the profile.'} activity={done}>
          <span className={styles.kept}>
            Kept · {thread.changes} {thread.changes === 1 ? 'change' : 'changes'}
          </span>
        </PiReply>
      )
    case 'expired':
      return (
        <PiReply text={thread.summary || 'I proposed changes.'} activity={done}>
          <span className={styles.undone}>Not applied · The profile changed</span>
        </PiReply>
      )
    case 'undone':
      return (
        <PiReply text={thread.summary || 'I changed the profile.'} activity={done}>
          <span className={styles.undone}>Undone</span>
        </PiReply>
      )
    case 'unchanged':
      return <PiReply text={thread.summary || 'I found nothing to change.'} activity={done} />
    case 'error':
      return (
        <MessageBar intent="error">
          <MessageBarBody className={styles.error}>{thread.error}</MessageBarBody>
        </MessageBar>
      )
    default:
      return null
  }
}
