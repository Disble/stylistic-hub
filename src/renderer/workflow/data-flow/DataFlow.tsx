import { Shield16Regular } from '@fluentui/react-icons'
import { useStyles, WHY_FIXED, WHY_FIXED_ANSWER } from './data-flow.constants'
import { dataFlowLine } from './data-flow.helpers'
import type { DataFlowProps } from './data-flow.types'

/** Says where the text of a step goes and, for a fixed step, why it cannot be changed. */
export function DataFlow({ step, providers }: DataFlowProps) {
  const styles = useStyles()
  return (
    <>
      <div className={styles.flow}>
        <Shield16Regular aria-hidden />
        <span>{dataFlowLine(step, providers)}</span>
      </div>
      {step.fixed && (
        <p className={styles.why}>
          <b className={styles.question}>{WHY_FIXED}</b> {WHY_FIXED_ANSWER}
        </p>
      )}
    </>
  )
}
