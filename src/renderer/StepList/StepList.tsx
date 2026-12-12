import { CheckmarkCircle20Filled, Circle20Regular } from '@fluentui/react-icons'
import { useStyles } from './StepList.constants'
import type { Step } from './StepList.types'

/** A one-line checklist whose items say, also to screen readers, whether each step is done. */
export function StepList({ steps }: { steps: Step[] }) {
  const styles = useStyles()
  return (
    <ol className={styles.list}>
      {steps.map(({ label, done }) => (
        <li key={label} aria-label={`${label} · ${done ? 'done' : 'to do'}`} className={styles.item}>
          {done ? (
            <CheckmarkCircle20Filled aria-hidden className={styles.done} />
          ) : (
            <Circle20Regular aria-hidden className={styles.todo} />
          )}
          {label}
        </li>
      ))}
    </ol>
  )
}
