import { FactList } from '../../datasets/fact-list'
import { StatePill } from '../../ui/state-pill'
import { TEST_PILLS, TestOutcome, changeLine, partsLine, usageLine } from '../test-card'
import { isSpanTest, recordLabel } from '../test-verdict'
import { useStyles } from './canvas-card.constants'
import type { CardContext, TestBodyProps } from './canvas-card.types'

/**
 * What a test will replay and try, with its estimate. While the test is planned this is where the user starts it:
 * the button and the estimate beside it are the test card's own. Once started it says where the test is.
 */
export function ReplayPlanBody({ test, starting }: TestBodyProps & Pick<CardContext, 'starting'>) {
  const styles = useStyles()
  const pill = TEST_PILLS[test.state]
  return (
    <>
      <FactList
        gap={6}
        facts={[
          isSpanTest(test) ? ['Replays', recordLabel(test)] : ['Parts', partsLine(test.parts)],
          ['Change', changeLine(test.edits)],
          ['Estimate', usageLine(test.estimate)],
          ...(test.watchedSuggestionId ? [['Watched', test.watchedSuggestionId] as [string, string]] : [])
        ]}
      />
      {test.state === 'planned' ? (
        <TestOutcome
          test={test}
          asked={starting.asked.has(test.id)}
          onStart={() => starting.start(test.id)}
        />
      ) : (
        <div className={styles.chips}>
          <StatePill text={pill.text} tone={pill.tone} />
        </div>
      )}
    </>
  )
}
