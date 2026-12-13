import { Badge, mergeClasses } from '@fluentui/react-components'
import { ChevronRight16Regular, LockClosed16Regular } from '@fluentui/react-icons'
import { ADJUST, HANDLED, NEEDS_SIGN_IN, useStyles } from './step-card.constants'
import { instructionsLine, modelLine } from './step-card.helpers'
import type { StepCardProps } from './step-card.types'

/** A step of the pipeline as a button: picking it opens its details. */
export function StepCard({ step, models, selected, onSelect }: StepCardProps) {
  const styles = useStyles()
  const model = modelLine(step, models)
  const instructions = instructionsLine(step)
  const adjustable = step.options.length > 0
  return (
    <button
      type="button"
      aria-current={selected ? 'true' : undefined}
      className={mergeClasses(styles.card, step.fixed && styles.fixed, selected && styles.selected)}
      onClick={() => onSelect(step.id)}
    >
      <span className={styles.title}>{step.title}</span>
      <span className={styles.text}>{step.summary}</span>
      {model && <span className={styles.text}>{model}</span>}
      {instructions && <span className={styles.text}>{instructions}</span>}
      {!step.available && (
        <Badge appearance="tint" color="danger">
          {NEEDS_SIGN_IN}
        </Badge>
      )}
      {adjustable ? (
        <span className={mergeClasses(styles.footer, styles.adjust)}>
          {ADJUST}
          <ChevronRight16Regular aria-hidden />
        </span>
      ) : (
        <span className={styles.footer}>
          <LockClosed16Regular aria-hidden />
          {HANDLED}
        </span>
      )}
    </button>
  )
}
