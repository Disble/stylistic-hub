import { StatePill } from '../../ui/state-pill'
import { PartCounts, TEST_PILLS, usageLine } from '../test-card'
import { NOT_FINISHED, useStyles } from './canvas-card.constants'
import type { TestBodyProps } from './canvas-card.types'

/** The counts of a finished test, part by part, and what it spent; a test that is not done says so. */
export function ResultBody({ test }: TestBodyProps) {
  const styles = useStyles()
  const { result } = test
  if (test.state !== 'done' || !result) {
    const pill = TEST_PILLS[test.state]
    return (
      <>
        <div className={styles.chips}>
          <StatePill text={pill.text} tone={pill.tone} />
        </div>
        <p className={styles.quiet}>{NOT_FINISHED}</p>
      </>
    )
  }
  return (
    <>
      {result.parts.map((part) => (
        <PartCounts key={`${part.chunkId}|${part.part}`} result={part} named={result.parts.length > 1} />
      ))}
      <p className={styles.quiet}>Spent {usageLine(result)}</p>
    </>
  )
}
