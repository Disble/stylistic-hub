import { Badge, mergeClasses } from '@fluentui/react-components'
import { BADGE, useStyles } from './state-pill.constants'
import type { StatePillProps } from './state-pill.types'

/** Where something stands as a pill: a dot that is filled, half filled or a ring, and the word. */
export function StatePill({ text, tone }: StatePillProps) {
  const styles = useStyles()
  return (
    <Badge
      className={styles.pill}
      {...BADGE[tone]}
      shape="rounded"
      size="large"
      icon={<span aria-hidden="true" className={mergeClasses(styles.dot, styles[tone])} />}
    >
      {text}
    </Badge>
  )
}
