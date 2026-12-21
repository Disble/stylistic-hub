import { Text } from '@fluentui/react-components'
import { FactList } from '../../datasets/fact-list'
import { formatMoment } from '../../metrics/format'
import { StatePill } from '../../ui/state-pill'
import { TEST_PILLS, useStyles } from './test-card.constants'
import { changeLine, partsLine, spanLabel, usageLine } from './test-card.helpers'
import { TestOutcome } from './TestOutcome'
import type { TestCardProps } from './test-card.types'

/** One test of an experiment: its state, what it replays and changes, its estimate, and what it came to. */
export function TestCard({ test, number, asked, onStart }: TestCardProps) {
  const styles = useStyles()
  const pill = TEST_PILLS[test.state]
  return (
    <section aria-label={`Test ${number}`} className={styles.card}>
      <div className={styles.head}>
        <Text as="h3" size={300} weight="semibold">
          Test {number}
        </Text>
        <StatePill text={pill.text} tone={pill.tone} />
        <Text size={200} className={styles.small}>
          Planned {formatMoment(test.createdAt)}
        </Text>
      </div>
      <FactList
        gap={8}
        facts={[
          test.spanId === undefined ? ['Parts', partsLine(test.parts)] : ['Replays', spanLabel(test)],
          ['Change', changeLine(test.edits)],
          ['Estimate', usageLine(test.estimate)]
        ]}
      />
      <TestOutcome test={test} asked={asked} onStart={onStart} />
    </section>
  )
}
