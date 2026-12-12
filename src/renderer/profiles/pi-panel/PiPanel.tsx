import { PiAnswer } from '../pi-answer'
import { PiComposer } from '../pi-composer'
import { PiIdle } from '../pi-idle'
import { BLOCKING_STATUSES, useStyles } from './pi-panel.constants'
import type { PiPanelProps } from './pi-panel.types'

/** The side panel where the user asks Pi, in words, to change the profile; Pi answers with marks in the text, never saves. */
export function PiPanel({ pi, fresh, disabled }: PiPanelProps) {
  const styles = useStyles()
  const { thread } = pi
  const busy = disabled || BLOCKING_STATUSES.includes(thread.status)

  return (
    <aside aria-label="Pi" className={styles.root}>
      <div className={styles.head}>
        <h2 className={styles.title}>Pi</h2>
        <p className={styles.footnote}>Pi marks its changes in the text. Nothing is saved until you save.</p>
      </div>
      <div className={styles.body}>
        {thread.status === 'idle' ? (
          <PiIdle fresh={fresh} busy={busy} onSend={pi.ask} />
        ) : (
          <>
            <p className={styles.request}>{thread.request}</p>
            <PiAnswer thread={thread} onKeep={pi.keep} onUndo={pi.undo} />
          </>
        )}
      </div>
      <PiComposer disabled={busy} onSend={pi.ask} />
    </aside>
  )
}
