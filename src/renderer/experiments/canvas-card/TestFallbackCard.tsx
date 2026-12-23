import { TestOutcome } from '../test-card'
import { useStyles } from './canvas-card.constants'
import type { TestFallbackCardProps } from './canvas-card.types'
import { ReplayPlanBody } from './ReplayPlanBody'

/**
 * The display-only card of a test the agent placed no card for: the canvas frame with the test's own plan, its state
 * and, while it is still planned, the button that starts it. It is not a stored card: it has no card id and no comment
 * box, so nothing on it can send a choice or a comment to the hub.
 */
export function TestFallbackCard({ test, number, starting, x, y, width }: TestFallbackCardProps) {
  const styles = useStyles()
  return (
    <div className={styles.place} style={{ left: x, top: y, width }}>
      <section aria-label={`Test ${number}`} className={styles.card}>
        <div className={styles.head}>
          <span className={styles.title}>Test {number}</span>
        </div>
        <div className={styles.body}>
          <ReplayPlanBody test={test} starting={starting} />
          {test.state !== 'planned' && <TestOutcome test={test} asked={false} />}
        </div>
      </section>
    </div>
  )
}
