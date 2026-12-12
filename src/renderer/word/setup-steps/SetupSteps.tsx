import { SetupStepItem } from '../setup-step-item'
import { useStyles } from './setup-steps.constants'
import type { SetupStepsProps } from './setup-steps.types'

/** The numbered setup steps once the module is downloaded. */
export function SetupSteps({ steps, current, busy, onAction }: SetupStepsProps) {
  const styles = useStyles()
  return (
    <ol className={styles.steps} aria-label="Setup steps">
      {steps.map((step, index) => (
        <SetupStepItem
          key={step.title}
          step={step}
          index={index}
          current={current}
          busy={busy}
          onAction={onAction}
        />
      ))}
    </ol>
  )
}
