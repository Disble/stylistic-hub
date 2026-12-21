import { Badge } from '@fluentui/react-components'
import { DECISION_PILLS, useMarkStyles } from '../suggestion-mark'
import { useStyles } from './marked-legend.constants'

/** What the marks of the text mean: a suggestion as the word processor marks it, and the pills of the decisions. */
export function MarkedLegend() {
  const styles = useStyles()
  const marks = useMarkStyles()
  return (
    <div className={styles.legend}>
      <span>
        <del className={marks.removed}>removed text</del>
        <ins className={marks.added}>added text</ins> a suggestion, marked as in the word processor
      </span>
      <span>
        <span className={styles.legendPills}>
          {Object.values(DECISION_PILLS).map((pill) => (
            <Badge
              key={pill.text}
              appearance="tint"
              color={pill.color}
              shape="rounded"
              size="small"
              className={marks.pillPlain}
            >
              {pill.text}
            </Badge>
          ))}
        </span>{' '}
        what you decided in Word
      </span>
    </div>
  )
}
