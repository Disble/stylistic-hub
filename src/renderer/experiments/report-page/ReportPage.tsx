import { Button } from '@fluentui/react-components'
import { ExploreTable } from '../../metrics/explore-view/explore-table'
import { Section, Surface } from '../../ui/layout'
import { conclusionOf, outcomeOf, requirementsOf } from '../experiment-figures'
import {
  CANNOT_TELL_NOTE,
  NO_CONCLUSION,
  NO_OUTCOME_NOTE,
  OUTCOME_NOTE,
  REQUIREMENTS_NOTE,
  REQUIREMENT_COLUMNS,
  TESTS_NOTE,
  TEST_COLUMNS,
  useStyles
} from './report-page.constants'
import { requirementRows, testRows } from './report-page.helpers'
import type { ReportSectionsProps } from './report-page.types'

/**
 * What the results of an experiment hold: what was kept, each requirement with its result and every test with its
 * numbers, each finished test leading into its result screens. What was kept and the requirements are what the agent
 * wrote on its canvas; every number comes from the saved tests. The experiment's Results step shows them inline, from
 * the first finished test on.
 */
export function ReportSections({ detail, cards, onOpenTest, onOpenTests, actions }: ReportSectionsProps) {
  const styles = useStyles()
  const conclusion = conclusionOf(cards)
  const requirements = requirementsOf(cards)
  return (
    <>
      <Surface size="small">
        <Section label="Outcome" title="Outcome">
          <p className={styles.headline}>{conclusion ? outcomeOf(conclusion) : NO_CONCLUSION}</p>
          <p className={styles.small}>{conclusion ? OUTCOME_NOTE : NO_OUTCOME_NOTE}</p>
        </Section>
      </Surface>
      {requirements && (
        <Surface size="small">
          <Section label="Requirements" title="Requirements">
            <ExploreTable
              label="Requirements"
              columns={REQUIREMENT_COLUMNS}
              rows={requirementRows(requirements)}
              sorted=""
              inCard
            />
            <p className={styles.small}>{REQUIREMENTS_NOTE}</p>
          </Section>
        </Surface>
      )}
      <Surface size="small">
        <Section label="Tests" title="Tests of this session, in order">
          <ExploreTable
            label="Tests of this session"
            columns={TEST_COLUMNS}
            rows={testRows(detail.tests, onOpenTest)}
            sorted=""
            inCard
          />
          <p className={styles.small}>{TESTS_NOTE}</p>
        </Section>
      </Surface>
      <p role="note" className={styles.cannot}>
        <strong>What these tests cannot tell you:</strong> {CANNOT_TELL_NOTE}
      </p>
      <div className={styles.actions}>
        <Button onClick={onOpenTests}>All tests of this experiment</Button>
        {actions}
      </div>
    </>
  )
}
