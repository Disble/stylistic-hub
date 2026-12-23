import { Button, MessageBar, MessageBarBody, Spinner, Text } from '@fluentui/react-components'
import { FAILED_HINT, RUNNING_TEXT, SPENDS, START, useStyles } from './test-card.constants'
import { usageLine } from './test-card.helpers'
import { PartCounts } from './PartCounts'
import type { TestOutcomeProps } from './test-card.types'

/**
 * What a test came to, by its state: a planned test has the button that starts it with its estimate beside it, a
 * running one says so, a done one lists its counts and what it spent, a failed one says why.
 */
export function TestOutcome({ test, asked, onStart }: TestOutcomeProps) {
  const styles = useStyles()
  if (test.state === 'planned')
    return (
      <div className={styles.start}>
        <Button appearance="primary" disabled={asked} onClick={onStart}>
          {asked ? START.asked : START.ready}
        </Button>
        <span className={styles.startText}>
          Estimated {usageLine(test.estimate)}. {SPENDS}
        </span>
      </div>
    )
  if (test.state === 'running')
    return (
      <div role="status" className={styles.running}>
        <Spinner size="tiny" />
        <span>{RUNNING_TEXT}</span>
      </div>
    )
  if (test.state === 'failed')
    return (
      <>
        <MessageBar intent="error">
          <MessageBarBody>{test.error}</MessageBarBody>
        </MessageBar>
        <Text size={200} className={styles.small}>
          {FAILED_HINT}
        </Text>
      </>
    )
  const result = test.result
  return (
    result && (
      <>
        <span>Spent {usageLine(result)}</span>
        {result.parts.map((part) => (
          <PartCounts key={`${part.chunkId}|${part.part}`} result={part} named={result.parts.length > 1} />
        ))}
      </>
    )
  )
}
