import { CheckmarkCircle20Filled, Circle20Regular, DismissCircle20Filled } from '@fluentui/react-icons'
import { useStyles } from './StepList.constants'
import type { Step } from './StepList.types'

/** A one-line checklist whose items say, also to screen readers, whether each step is done. */
export function StepList({ steps }: { steps: Step[] }) {
  const styles = useStyles()
  return (
    <ol className={styles.list}>
      {steps.map(({ label, done, state, detail }) => (
        <li key={label} aria-label={`${label} · ${done ? 'done' : 'to do'}`} className={styles.item}>
          {done ? (
            <CheckmarkCircle20Filled aria-hidden className={styles.done} />
          ) : state === 'failed' ? (
            <DismissCircle20Filled aria-hidden className={styles.failed} />
          ) : (
            <Circle20Regular aria-hidden className={state === 'working' ? styles.working : styles.todo} />
          )}
          {label}
          {detail}
        </li>
      ))}
    </ol>
  )
}
