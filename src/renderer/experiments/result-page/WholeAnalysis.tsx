import { formatCost } from '../../metrics/format'
import { ExploreTable } from '../../metrics/explore-view/explore-table'
import { testVerdict } from '../test-verdict'
import { CannotTell } from './CannotTell'
import { VerdictBox } from './VerdictBox'
import { WHOLE_COLUMNS, useStyles } from './result-page.constants'
import { wholeRows } from './result-page.helpers'
import type { TestView } from './result-page.types'

/** What the author reads when a test replayed several parts: the counts part by part, and the totals of all of them. */
export function WholeAnalysis({ view, onPart }: { view: TestView; onPart: (part: number) => void }) {
  const styles = useStyles()
  return (
    <div className={styles.body}>
      <VerdictBox verdict={testVerdict(view.test)}>
        {!view.test.watchedSuggestionId && (
          <span className={styles.line}>
            This test had no objective, so it only reports what moved. A part with too few accepted
            suggestions gets no reading.
          </span>
        )}
      </VerdictBox>
      <div>
        <h2 className={styles.heading}>What moved, part by part</h2>
        <p className={styles.small}>
          Each part is read by itself against what an unchanged flow can lose in a part of its size. Select a
          part to see its result, its text and its steps.
        </p>
      </div>
      <ExploreTable
        label="Parts of the test"
        columns={WHOLE_COLUMNS}
        rows={wholeRows(view, onPart)}
        sorted=""
      />
      <p className={styles.small}>
        The test spent {formatCost(view.test.result!.cost)} in all, which the record keeps for the test, not
        for each part.
      </p>
      <CannotTell />
    </div>
  )
}
