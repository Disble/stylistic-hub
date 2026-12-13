import { Text } from '@fluentui/react-components'
import { FALLBACK_STEPS, UPDATE_SERVER, useStyles } from './read-only-pipeline.constants'

/** Today's steps, with no controls, for a server that cannot describe its pipeline. */
export function ReadOnlyPipeline() {
  const styles = useStyles()
  return (
    <>
      <ol aria-label="Workflow steps, in order" className={styles.list}>
        {FALLBACK_STEPS.map((step) => (
          <li key={step.id} className={styles.step}>
            <Text weight="semibold">{step.title}</Text>
            <Text size={200} className={styles.summary}>
              {step.summary}
            </Text>
          </li>
        ))}
      </ol>
      <Text as="p" className={styles.note}>
        {UPDATE_SERVER}
      </Text>
    </>
  )
}
