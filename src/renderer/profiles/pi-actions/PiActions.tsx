import { Button } from '@fluentui/react-components'
import { useStyles } from './pi-actions.constants'
import type { PiActionsProps } from './pi-actions.types'

/** What the user can do with an open proposal: keep the whole of it, or undo the whole of it. */
export function PiActions({ onKeep, onUndo }: PiActionsProps) {
  const styles = useStyles()
  return (
    <div className={styles.actions}>
      <Button size="small" appearance="primary" className={styles.button} onClick={onKeep}>
        Keep
      </Button>
      <Button size="small" className={styles.button} onClick={onUndo}>
        Undo
      </Button>
    </div>
  )
}
