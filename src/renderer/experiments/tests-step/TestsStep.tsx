import { Button, MessageBar, MessageBarBody } from '@fluentui/react-components'
import { useCopy } from '../../ui/copy-button'
import { PlannedTests } from '../planned-tests'
import { CANVAS_NOTE, NO_TESTS, OPEN_CANVAS, WAITING_FOR_AGENT, useStyles } from './tests-step.constants'
import { agentMessage } from './tests-step.helpers'
import type { TestsStepProps } from './tests-step.types'

/**
 * The tests step: every test of the experiment, oldest first, each in its card, and, after the list, the way to the
 * canvas. While there are no tests yet a message takes the place of the list.
 */
export function TestsStep({ tests, name, waiting, starting, onOpenCanvas, onOpenPart }: TestsStepProps) {
  const styles = useStyles()
  const message = agentMessage(name)
  const { copied, copy } = useCopy(message)
  return (
    <>
      {starting.error && (
        <MessageBar intent="error">
          <MessageBarBody>{starting.error}</MessageBarBody>
        </MessageBar>
      )}
      {tests.length > 0 ? (
        <PlannedTests tests={tests} starting={starting} onOpenPart={onOpenPart} />
      ) : waiting ? (
        <div className={styles.agent}>
          <p className={styles.waiting}>{WAITING_FOR_AGENT.title}</p>
          <p className={styles.quiet}>{WAITING_FOR_AGENT.text}</p>
          <code className={styles.message}>{message}</code>
          <div>
            <Button appearance="primary" onClick={() => void copy()}>
              {copied ? WAITING_FOR_AGENT.copied : WAITING_FOR_AGENT.copy}
            </Button>
          </div>
        </div>
      ) : (
        <p className={styles.quiet}>{NO_TESTS}</p>
      )}
      <div className={styles.foot}>
        <Button onClick={onOpenCanvas}>{OPEN_CANVAS}</Button>
        <span className={styles.quiet}>{CANVAS_NOTE}</span>
      </div>
    </>
  )
}
