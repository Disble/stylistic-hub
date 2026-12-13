import { Button, Text } from '@fluentui/react-components'
import { useStyles } from './models-summary.constants'
import { summaryCopy } from './models-summary.helpers'
import type { ModelsSummaryProps } from './models-summary.types'

/** Which models the AI steps use, with the way to change them all on AI provider. */
export function ModelsSummary({ names, onOpenProvider }: ModelsSummaryProps) {
  const styles = useStyles()
  const { title, text, action } = summaryCopy(names)
  return (
    <section aria-label="AI models" className={styles.summary}>
      <Text weight="semibold">{title}</Text>
      <Text size={200} className={styles.text}>
        {text}
      </Text>
      <Button size="small" onClick={onOpenProvider}>
        {action}
      </Button>
    </section>
  )
}
