import { PiActions } from '../pi-actions'
import { PiAnswer } from '../pi-answer'
import { PiComposer } from '../pi-composer'
import { PiIdle } from '../pi-idle'
import { PiRequest } from '../pi-request'
import { useProposalCapabilities } from '../use-proposal-capabilities'
import { BLOCKING_STATUSES, useStyles } from './pi-panel.constants'
import type { PiPanelProps } from './pi-panel.types'

/** The side panel where the user asks Pi, in words, to change the profile; Pi answers with marks in the text, never saves. */
export function PiPanel({ pi, fresh, disabled }: PiPanelProps) {
  const styles = useStyles()
  const { thread } = pi
  const images = useProposalCapabilities()
  const busy = disabled || BLOCKING_STATUSES.includes(thread.status)
  // A follow-up that came back with nothing new leaves the proposal open: its Keep and Undo stay in reach.
  const open = pi.preview !== undefined && thread.status !== 'proposal' && thread.status !== 'asking'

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
            {pi.history.map((past) => (
              <div key={past.id} className={styles.exchange}>
                <PiRequest request={past.request} quote={past.quote} images={past.images} />
                <PiAnswer thread={past} />
              </div>
            ))}
            <PiRequest request={thread.request} quote={thread.quote} images={thread.images} />
            <PiAnswer thread={thread} onKeep={pi.keep} onUndo={pi.undo} />
            {open && <PiActions onKeep={pi.keep} onUndo={pi.undo} />}
          </>
        )}
      </div>
      <PiComposer
        disabled={busy}
        {...(thread.status === 'asking' ? { active: thread, onCancel: pi.cancel } : {})}
        quote={pi.quote}
        images={images}
        onRemoveQuote={pi.removeQuote}
        onSend={pi.ask}
      />
    </aside>
  )
}
