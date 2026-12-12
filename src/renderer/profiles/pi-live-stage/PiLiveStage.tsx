import { formatDuration } from '../pi-stages/pi-stages.helpers'
import { useElapsed } from '../use-elapsed'
import { useStyles } from './pi-live-stage.constants'
import type { PiLiveStageProps } from './pi-live-stage.types'

/** The stage Pi is in: its words moving, and how long Pi has been in it. */
export function PiLiveStage({ label, startedAt }: PiLiveStageProps) {
  const styles = useStyles()
  const elapsed = useElapsed(startedAt)
  return (
    <div className={styles.live}>
      <span className={styles.label}>{label}</span>
      {elapsed !== undefined && (
        <span aria-hidden className={styles.elapsed}>
          {formatDuration(elapsed)}
        </span>
      )}
    </div>
  )
}
