import { Text } from '@fluentui/react-components'
import { formatMoment } from '../../metrics/format'
import { ReplayPlanBody } from '../canvas-card/ReplayPlanBody'
import type { StartTest } from '../use-start-test'
import { useStyles } from './test-card.constants'
import { TestOutcome } from './TestOutcome'
import type { TestCardProps } from './test-card.types'

/**
 * One test of the "Show all tests" list: its number and when it was planned, the facts of the canvas Replay plan card
 * (what it replays, what it changes, its estimate, its state and, while planned, the button that starts it), and the
 * outcome of a test already started.
 */
export function TestCard({ test, number, asked, onStart }: TestCardProps) {
  const styles = useStyles()
  const starting: StartTest = {
    start: () => onStart(),
    asked: asked ? new Set([test.id]) : new Set<string>(),
    error: undefined
  }
  return (
    <section aria-label={`Test ${number}`} className={styles.card}>
      <div className={styles.head}>
        <Text as="h3" size={300} weight="semibold">
          Test {number}
        </Text>
        <Text size={200} className={styles.small}>
          Planned {formatMoment(test.createdAt)}
        </Text>
      </div>
      <ReplayPlanBody test={test} starting={starting} />
      {test.state !== 'planned' && <TestOutcome test={test} asked={asked} onStart={onStart} />}
    </section>
  )
}
