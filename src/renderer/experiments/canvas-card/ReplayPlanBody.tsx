import { Details } from '../../ui/layout'
import { StatePill } from '../../ui/state-pill'
import { TEST_PILLS } from '../test-card/test-card.constants'
import { changeLine, partsLine, usageLine } from '../test-card/test-card.helpers'
import { TestOutcome } from '../test-card/TestOutcome'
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
  const span = isSpanTest(test)
  return (
    <>
      <Details
        size="medium"
        gap={6}
        tabular
        items={[
          span
            ? { term: 'Replays', value: recordLabel(test) }
            : { term: 'Parts', value: partsLine(test.parts) },
          { term: 'Change', value: changeLine(test.edits) },
          { term: 'Estimate', value: usageLine(test.estimate) },
          ...(test.watchedSuggestionId ? [{ term: 'Watched', value: test.watchedSuggestionId }] : [])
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
