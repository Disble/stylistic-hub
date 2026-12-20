import { StatePill } from '../../ui/state-pill'
import { partsLine } from '../test-card'
import { READING_WORDS, readingToneOf } from '../test-verdict'
import { useStyles } from './canvas-card.constants'
import type { PartFiguresProps } from './canvas-card.types'

/** The figures of one replayed part on a Result card; the part is named above them when the test replayed several. */
export function PartFigures({ result, named }: PartFiguresProps) {
  const styles = useStyles()
  const { comparison } = result
  const { watched, label } = comparison
  return (
    <>
      {named && <span className={styles.strong}>{partsLine([result])}</span>}
      {watched && (
        <>
          <div className={styles.row}>
            <span className={styles.quiet}>Before</span>
            <span>A suggestion</span>
          </div>
          <div className={styles.row}>
            <span className={styles.quiet}>Now</span>
            <span>{watched.repeated ? 'A suggestion' : 'No suggestion'}</span>
          </div>
        </>
      )}
      <div className={styles.row}>
        <span>
          Accepted lost{' '}
          <span className={styles.strong}>
            {comparison.acceptedLost} of {comparison.accepted}
          </span>
        </span>
        {label && <StatePill text={READING_WORDS[label]} tone={readingToneOf(label)} />}
      </div>
      <div className={styles.row}>
        <span className={styles.quiet}>Total</span>
        <span>
          {comparison.totalNow} now, {comparison.totalBefore} before
        </span>
      </div>
    </>
  )
}
