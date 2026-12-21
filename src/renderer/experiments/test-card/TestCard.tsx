import { Text } from '@fluentui/react-components'
import { formatMoment } from '../../metrics/format'
import { Details } from '../../ui/layout'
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
      <Details
        size="medium"
        gap={8}
        tabular
        items={[
          test.spanId === undefined
            ? { term: 'Parts', value: partsLine(test.parts) }
            : { term: 'Replays', value: spanLabel(test) },
          { term: 'Change', value: changeLine(test.edits) },
          { term: 'Estimate', value: usageLine(test.estimate) }
        ]}
      />
      <TestOutcome test={test} asked={asked} onStart={onStart} />
    </section>
  )
}
