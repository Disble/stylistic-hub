import { Text } from '@fluentui/react-components'
import { useStyles, WHY_FIXED, WHY_FIXED_ANSWER } from './data-flow.constants'
import { dataFlowLine } from './data-flow.helpers'
import type { DataFlowProps } from './data-flow.types'

/** Says where the text of a step goes and, for a fixed step, why it cannot be changed. */
export function DataFlow({ step, providers }: DataFlowProps) {
  const styles = useStyles()
  return (
    <>
      <Text as="p" className={styles.text}>
        {dataFlowLine(step, providers)}
      </Text>
      {step.fixed && (
        <Text as="p" className={styles.text}>
          <b>{WHY_FIXED}</b> {WHY_FIXED_ANSWER}
        </Text>
      )}
    </>
  )
}
