import { mergeClasses } from '@fluentui/react-components'
import { ChevronRight16Regular, LockClosed16Regular } from '@fluentui/react-icons'
import { StepIcon } from '../step-icon'
import { ADJUST, HANDLED, NEEDS_SIGN_IN, useStyles } from './step-card.constants'
import { barPercent, instructionsLine, liveTone, modelLine, tileTone, togglesLine } from './step-card.helpers'
import type { StepCardProps } from './step-card.types'

/** A step of the pipeline as a button: picking it opens its details. */
export function StepCard({ step, models, selected, onSelect, live }: StepCardProps) {
  const styles = useStyles()
  const model = modelLine(step, models)
  const instructions = instructionsLine(step)
  const switches = togglesLine(step)
  const badge = live?.badges[step.id]
  const working = live !== undefined && live.workingId === step.id
  const adjustable = step.options.length > 0
  return (
    <button
      type="button"
      aria-current={selected ? 'true' : undefined}
      className={mergeClasses(styles.card, step.fixed && styles.fixed, selected && styles.selected)}
      onClick={() => onSelect(step.id)}
    >
      <span className={styles.top}>
        <span className={mergeClasses(styles.tile, styles[tileTone(step)])}>
          <StepIcon name={step.icon} />
        </span>
        {badge ? (
          <span className={mergeClasses(styles.badge, styles[liveTone(badge)])}>{badge}</span>
        ) : (
          !step.available && <span className={styles.badge}>{NEEDS_SIGN_IN}</span>
        )}
      </span>
      <span className={styles.title}>{step.title}</span>
      <span className={styles.text}>{step.summary}</span>
      {instructions && <span className={styles.text}>{instructions}</span>}
      {switches && <span className={styles.text}>{switches}</span>}
      {model && (
        <span className={mergeClasses(styles.text, model.known ? styles.model : styles.noModel)}>
          {working ? `${model.text} · section ${live.section.k} of ${live.section.n}` : model.text}
        </span>
      )}
      {working && (
        <span aria-hidden className={styles.track}>
          <span
            data-testid="live-bar"
            className={styles.fill}
            style={{ width: `${barPercent(live.section)}%` }}
          />
        </span>
      )}
      {adjustable ? (
        <span className={mergeClasses(styles.footer, styles.adjust)}>
          {ADJUST}
          <ChevronRight16Regular aria-hidden fontSize={14} />
        </span>
      ) : (
        <span className={mergeClasses(styles.footer, styles.handled)}>
          <LockClosed16Regular aria-hidden fontSize={14} />
          {HANDLED}
        </span>
      )}
    </button>
  )
}
