import { Button, MessageBar, MessageBarBody } from '@fluentui/react-components'
import { OPEN_CANVAS } from '../tests-step'
import { CANVAS_NOTE, useStyles } from './planned-tests.constants'
import { PlannedTest } from './PlannedTest'
import type { PlannedTestsProps } from './planned-tests.types'

/**
 * The tests waiting for the author's OK, each numbered among all the experiment's tests and shown in full so the author
 * can weigh it before it spends anything, then the way to the canvas when nothing below leads there.
 */
export function PlannedTests({ tests, starting, canvasLink, onOpenCanvas, onOpenPart }: PlannedTestsProps) {
  const styles = useStyles()
  return (
    <div className={styles.list}>
      {starting.error && (
        <MessageBar intent="error">
          <MessageBarBody>{starting.error}</MessageBarBody>
        </MessageBar>
      )}
      {tests.map(
        (test, index) =>
          test.state === 'planned' && (
            <PlannedTest
              key={test.id}
              test={test}
              number={index + 1}
              asked={starting.asked.has(test.id)}
              onStart={() => starting.start(test.id)}
              onOpenPart={() => onOpenPart(test.id)}
            />
          )
      )}
      {canvasLink && (
        <div className={styles.canvas}>
          <Button onClick={onOpenCanvas}>{OPEN_CANVAS}</Button>
          <span className={styles.quiet}>{CANVAS_NOTE}</span>
        </div>
      )}
    </div>
  )
}
