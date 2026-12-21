import { Button, MessageBar, MessageBarBody } from '@fluentui/react-components'
import { useState } from 'react'
import { useCopy } from '../../ui/copy-button'
import { CanvasPreview } from '../canvas-preview'
import { TestCard } from '../test-card'
import {
  ALL_TESTS,
  CANVAS_TEXT,
  COPIED_MESSAGE,
  COPY_MESSAGE,
  NO_TESTS,
  OPEN_CANVAS,
  WAITING,
  WAITING_TEXT,
  useStyles
} from './tests-step.constants'
import { summaryOf } from '../experiment-figures'
import { agentMessage } from './tests-step.helpers'
import type { TestsStepProps, WaitingForAgentProps } from './tests-step.types'

/**
 * The tests step: the canvas in small with the button that opens it, and, below, the tests of the experiment, oldest
 * first, each with what it needs from the author: nothing, or their OK to start. A planned test is also on the canvas
 * when the agent placed its plan there; this list is where it is found when it did not.
 */
export function TestsStep({
  tests,
  planned,
  numbers,
  updatedAt,
  starting,
  cards,
  onOpenCanvas
}: TestsStepProps) {
  const styles = useStyles()
  const [listed, setListed] = useState(false)
  const total = tests.length + planned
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
              {listed ? ALL_TESTS.hide : ALL_TESTS.show} ({total})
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
              number={numbers?.get(test.id) ?? index + 1}
              asked={starting.asked.has(test.id)}
              onStart={() => starting.start(test.id)}
            />
          ))}
        </div>
      )}
    </>
  )
}

/**
 * The tests step while the experiment just started, with no tests and no cards: the same canvas in small, and beside it
 * the wait for the agent with the message that tells it what to do.
 */
export function WaitingForAgent({ name, cards, onOpenCanvas }: WaitingForAgentProps) {
  const styles = useStyles()
  const message = agentMessage(name)
  const { copied, copy } = useCopy(message)
  return (
    <div className={styles.canvas}>
      <CanvasPreview cards={cards} />
      <div className={styles.side}>
        <p className={styles.waiting}>{WAITING}</p>
        <p className={styles.text}>{WAITING_TEXT}</p>
        <code className={styles.message}>{message}</code>
        <span className={styles.buttons}>
          <Button appearance="primary" onClick={() => void copy()}>
            {copied ? COPIED_MESSAGE : COPY_MESSAGE}
          </Button>
          <Button onClick={onOpenCanvas}>{OPEN_CANVAS}</Button>
        </span>
      </div>
    </div>
  )
}
