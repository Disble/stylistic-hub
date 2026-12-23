import { StatePill } from '../../ui/state-pill'
import { TEST_PILLS } from '../test-card'
import { isSpanTest, recordLabel, testVerdict } from '../test-verdict'
import { CANNOT_TELL_SHORT, NOT_FINISHED, useStyles } from './canvas-card.constants'
import type { TestBodyProps } from './canvas-card.types'
import { PartFigures } from './PartFigures'

/**
 * A finished test in short, as the mockup's Result card draws it: the verdict, then for each part the watched point
 * before and now, the accepted suggestions lost with how that reads, and the totals. A test that is not done says so.
 */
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
  if (isSpanTest(test))
    return (
      <>
        <div className={styles.strong}>{recordLabel(test)}</div>
        <p className={styles.quiet}>{testVerdict(test).sentence}</p>
      </>
    )
  return (
    <>
      <div className={styles.strong}>{testVerdict(test).sentence}</div>
      {result.parts.map((part) => (
        <PartFigures key={`${part.chunkId}|${part.part}`} result={part} named={result.parts.length > 1} />
      ))}
      <p className={styles.note}>{CANNOT_TELL_SHORT}</p>
    </>
  )
}
