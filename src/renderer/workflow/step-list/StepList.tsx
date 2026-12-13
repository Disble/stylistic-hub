import { mergeClasses } from '@fluentui/react-components'
import { Arrow } from '../arrow'
import { StepCard } from '../step-card'
import { useStyles } from './step-list.constants'
import type { StepListProps } from './step-list.types'

/** The steps of one group as an ordered list of cards, with an arrow between them when they run in sequence. */
export function StepList({ steps, models, selectedId, onSelect, connected, label, live }: StepListProps) {
  const styles = useStyles()
  return (
    <ol aria-label={label} className={mergeClasses(styles.list, connected && styles.connected)}>
      {steps.map((step, index) => (
        <li key={step.id} className={styles.item}>
          <StepCard
            step={step}
            models={models}
            selected={step.id === selectedId}
            onSelect={onSelect}
            live={live}
          />
          {connected && index < steps.length - 1 && <Arrow className={styles.arrow} />}
        </li>
      ))}
    </ol>
  )
}
