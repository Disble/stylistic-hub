import { Button, mergeClasses, Spinner } from '@fluentui/react-components'
import { Checkmark16Filled } from '@fluentui/react-icons'
import { Surface } from '../../ui/layout'
import { useStyles } from './setup-step-item.constants'
import type { SetupStepItemProps } from './setup-step-item.types'

/** One setup step with its marker and, for the current step, the Add button. */
export function SetupStepItem({ step, index, current, busy, onAction }: SetupStepItemProps) {
  const styles = useStyles()
  return (
    <li aria-label={`${step.title} · ${step.done ? 'done' : 'to do'}`}>
      <Surface className={styles.step}>
        <span
          aria-hidden
          className={mergeClasses(
            styles.marker,
            step.done && styles.markerDone,
            index === current && styles.markerCurrent
          )}
        >
          {step.done ? <Checkmark16Filled /> : index + 1}
        </span>
        <span className={styles.stepText}>
          <h2 className={styles.stepTitle}>{step.title}</h2>
          <p className={styles.muted}>{step.body}</p>
          {index === current && index < 2 && (
            <span>
              <Button
                appearance="primary"
                disabled={busy !== undefined}
                {...(busy === 'connect' && { icon: <Spinner size="tiny" /> })}
                onClick={() => onAction('connect')}
              >
                {busy === 'connect' ? 'Adding to Word…' : 'Add to Word'}
              </Button>
            </span>
          )}
        </span>
      </Surface>
    </li>
  )
}
