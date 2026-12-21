import { Checkmark12Filled, Dismiss12Filled } from '@fluentui/react-icons'
import { DECISION_TEXT, UNDECIDED_TEXT, useStyles } from './decision-mark.constants'
import type { DecisionMarkProps } from './decision-mark.types'

/** What the author decided on a suggestion: a check or a cross and the words, or that it is undecided. */
export function DecisionMark({ decision }: DecisionMarkProps) {
  const styles = useStyles()
  if (!decision) return <>{UNDECIDED_TEXT}</>
  const Icon = decision === 'accept' ? Checkmark12Filled : Dismiss12Filled
  return (
    <span className={styles.line}>
      <Icon aria-hidden className={decision === 'accept' ? styles.accepted : styles.rejected} />
      {DECISION_TEXT[decision]}
    </span>
  )
}
