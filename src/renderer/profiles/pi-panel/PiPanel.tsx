import { Button, Popover, PopoverSurface, PopoverTrigger } from '@fluentui/react-components'
import { Compose20Regular } from '@fluentui/react-icons'
import { useId, useState } from 'react'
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
  const [confirming, setConfirming] = useState(false)
  const title = useId()
  const description = useId()
  const busy = disabled || BLOCKING_STATUSES.includes(thread.status)
  // A follow-up that came back with nothing new leaves the proposal open: its Keep and Undo stay in reach.
  const open = pi.preview !== undefined && thread.status !== 'proposal' && thread.status !== 'asking'

  return (
    <aside aria-label="Pi" className={styles.root}>
      <div className={styles.head}>
        <div className={styles.heading}>
          <h2 className={styles.title}>Pi</h2>
          <Popover
            surfaceMotion={null}
            withArrow
            positioning="below-end"
            open={confirming}
            onOpenChange={(_, data) => setConfirming(data.open)}
          >
            <PopoverTrigger disableButtonEnhancement>
              <Button
                appearance="subtle"
                icon={<Compose20Regular />}
                aria-label="New chat"
                title={
                  busy
                    ? 'Finish or cancel the request first'
                    : pi.preview
                      ? 'Keep or undo the changes first'
                      : 'New chat'
                }
                disabled={busy || Boolean(pi.preview) || thread.status === 'idle'}
              />
            </PopoverTrigger>
            <PopoverSurface
              role="dialog"
              aria-labelledby={title}
              aria-describedby={description}
              className={styles.confirmation}
            >
              <h3 className={styles.question} id={title}>
                Start a new chat?
              </h3>
              <p className={styles.description} id={description}>
                Your current conversation will be lost. Your profile won’t be affected.
              </p>
              <div className={styles.actions}>
                <Button size="small" onClick={() => setConfirming(false)}>
                  Cancel
                </Button>
                <Button
                  size="small"
                  appearance="primary"
                  onClick={() => {
                    setConfirming(false)
                    pi.newChat()
                  }}
                >
                  New chat
                </Button>
              </div>
            </PopoverSurface>
          </Popover>
        </div>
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
