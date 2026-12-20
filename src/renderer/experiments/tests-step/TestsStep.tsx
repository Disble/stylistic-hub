import { Button, MessageBar, MessageBarBody } from '@fluentui/react-components'
import { useState } from 'react'
import { CanvasPreview } from '../canvas-preview'
import { TestCard } from '../test-card'
import { ALL_TESTS, CANVAS_TEXT, NO_TESTS, OPEN_CANVAS, useStyles } from './tests-step.constants'
import { summaryOf } from '../experiment-figures'
import type { TestsStepProps } from './tests-step.types'

/**
 * The tests step: the canvas in small with the button that opens it, and, below, the tests of the experiment, oldest
 * first, each with what it needs from the author: nothing, or their OK to start. A planned test is also on the canvas
 * when the agent placed its plan there; this list is where it is found when it did not.
 */
export function TestsStep({ tests, updatedAt, starting, cards, onOpenCanvas }: TestsStepProps) {
  const styles = useStyles()
  const [listed, setListed] = useState(false)
  const planned = tests.filter(({ state }) => state === 'planned').length
  return (
    <>
      <div className={styles.canvas}>
        <CanvasPreview cards={cards} />
        <div className={styles.side}>
          <div className={styles.summary}>{summaryOf(tests, updatedAt)}</div>
          {planned > 0 && (
            <p className={styles.waiting}>
              {planned} {planned === 1 ? 'test is' : 'tests are'} waiting for your OK.
            </p>
          )}
          <p className={styles.text}>{CANVAS_TEXT}</p>
          <Button appearance="primary" onClick={onOpenCanvas}>
            {OPEN_CANVAS}
          </Button>
          {tests.length > 0 && (
            <Button appearance="subtle" aria-expanded={listed} onClick={() => setListed(!listed)}>
              {listed ? ALL_TESTS.hide : ALL_TESTS.show} ({tests.length})
            </Button>
          )}
        </div>
      </div>
      {starting.error && (
        <MessageBar intent="error">
          <MessageBarBody>{starting.error}</MessageBarBody>
        </MessageBar>
      )}
      {tests.length === 0 && <p className={styles.quiet}>{NO_TESTS}</p>}
      {listed && (
        <div className={styles.list}>
          {tests.map((test, index) => (
            <TestCard
              key={test.id}
              test={test}
              number={index + 1}
              asked={starting.asked.has(test.id)}
              onStart={() => starting.start(test.id)}
            />
          ))}
        </div>
      )}
    </>
  )
}
