import { mergeClasses, Text } from '@fluentui/react-components'
import { Checkmark16Filled } from '@fluentui/react-icons'
import { STATUS_TEXT, useStyles } from './experiment-step.constants'
import type { ExperimentStepProps } from './experiment-step.types'

/** One of the three steps of an experiment: its number in a circle on a line down the page, and its card. */
export function ExperimentStep({ number, title, status, last, children }: ExperimentStepProps) {
  const styles = useStyles()
  return (
    <section aria-label={`Step ${number}: ${title}`} className={styles.step}>
      <div className={styles.rail}>
        <span aria-hidden="true" className={mergeClasses(styles.circle, styles[status])}>
          {status === 'done' ? <Checkmark16Filled /> : number}
        </span>
        {!last && <span aria-hidden="true" className={styles.line} />}
      </div>
      <div
        className={mergeClasses(
          styles.card,
          status === 'current' && styles.cardCurrent,
          last && styles.cardLast
        )}
      >
        <div className={styles.heading}>
          <Text as="h2" size={400} weight="semibold">
            {number}. {title}
          </Text>
          <Text
            size={200}
            className={mergeClasses(styles.status, status === 'current' && styles.statusCurrent)}
          >
            {STATUS_TEXT[status]}
          </Text>
        </div>
        {children}
      </div>
    </section>
  )
}
