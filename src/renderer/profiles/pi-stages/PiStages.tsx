import { Checkmark12Regular } from '@fluentui/react-icons'
import { PiLiveStage } from '../pi-live-stage'
import { useStyles } from './pi-stages.constants'
import { doneLabel, liveLabel } from './pi-stages.helpers'
import type { PiStagesProps } from './pi-stages.types'

/**
 * What Pi did, stage by stage: the ones it has finished with how long each took, and while it works the one it
 * is in. What the model thought sits in a section that starts closed.
 */
export function PiStages({ stages, thinking, working }: PiStagesProps) {
  const styles = useStyles()
  const live = working ? stages.at(-1) : undefined
  const finished = working ? stages.slice(0, -1) : stages
  return (
    <div className={styles.root}>
      {finished.length > 0 && (
        <ul className={styles.list} aria-label="What Pi did">
          {finished.map((record) => (
            <li key={`${record.stage}-${record.startedAt}`} className={styles.done}>
              <Checkmark12Regular aria-hidden className={styles.check} />
              {doneLabel(record.stage, (record.endedAt ?? record.startedAt) - record.startedAt)}
            </li>
          ))}
        </ul>
      )}
      {working && (
        <PiLiveStage
          key={live?.startedAt}
          label={liveLabel(live?.stage ?? 'reading')}
          startedAt={live?.startedAt}
        />
      )}
      {thinking !== '' && (
        <details className={styles.thinking}>
          <summary className={styles.summary}>Thinking</summary>
          <p className={styles.thought}>{thinking}</p>
        </details>
      )}
    </div>
  )
}
