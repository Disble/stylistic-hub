import { Sparkle16Regular } from '@fluentui/react-icons'
import { useStyles } from './pi-reply.constants'
import type { PiReplyProps } from './pi-reply.types'

/** One message from Pi: its avatar, its words and whatever goes under them (buttons, a badge). */
export function PiReply({ text, status, children }: PiReplyProps) {
  const styles = useStyles()
  return (
    <div className={styles.reply} role={status ? 'status' : undefined}>
      <span aria-hidden className={styles.avatar}>
        <Sparkle16Regular />
      </span>
      <div className={styles.body}>
        {text !== undefined && <p className={styles.text}>{text}</p>}
        {children}
      </div>
    </div>
  )
}
