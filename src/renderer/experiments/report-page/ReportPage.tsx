import { Button, MessageBar, MessageBarBody } from '@fluentui/react-components'
import { DatasetHeader } from '../../datasets/dataset-header'
import { ExploreTable } from '../../metrics/explore-view/explore-table'
import { useHeaderStyles } from '../../metrics/explore-view/header-styles'
import { formatCost, formatLocalDay } from '../../metrics/format'
import { Section, Surface } from '../../ui/layout'
import { ServerWaiting } from '../../ui/server-waiting'
import { conclusionOf, outcomeOf, requirementsOf, spentOf, startedOf, testsOf } from '../experiment-figures'
import { useCanvas } from '../use-canvas'
import { useExperiment } from '../use-experiment'
import {
  CANNOT_TELL_NOTE,
  NO_CONCLUSION,
  OUTCOME_NOTE,
  REQUIREMENTS_NOTE,
  REQUIREMENT_COLUMNS,
  TESTS_NOTE,
  TEST_COLUMNS,
  WAITING,
  useStyles
} from './report-page.constants'
import { requirementRows, testRows } from './report-page.helpers'
import type { ReportPageProps } from './report-page.types'

/**
 * The final report of an experiment: what was kept, each requirement with its result, and every test with its numbers,
 * each leading into the result screens of that test. What was kept and the requirements are what the agent wrote on its
 * canvas; every number comes from the saved tests.
 */
export function ReportPage({ experimentId, nav }: ReportPageProps) {
  const styles = useStyles()
  const header = useHeaderStyles()
  const { detail, load } = useExperiment(experimentId)
  const { cards, load: canvas } = useCanvas(experimentId, false)
  if (load.waiting || canvas.waiting) return <ServerWaiting label={WAITING} />
  const failure = load.error ?? canvas.error
  const conclusion = conclusionOf(cards)
  const requirements = requirementsOf(cards)
  return (
    <div className={header.screen}>
      <DatasetHeader
        crumbs={[
          { label: 'Experiments', onOpen: nav.list },
          { label: detail?.name ?? 'Experiment', onOpen: () => nav.page(experimentId) },
          { label: 'Final report' }
        ]}
        title={detail?.name ?? 'Final report'}
        description={
          detail &&
          [
            detail.state === 'closed' ? `Closed · ${formatLocalDay(detail.updatedAt)}` : 'Not finished yet',
            `${testsOf(startedOf(detail.tests))} run`,
            `${formatCost(spentOf(detail.tests))} in total`
          ].join(' · ')
        }
      />
      {failure && (
        <div className={styles.notices}>
          <MessageBar intent="error">
            <MessageBarBody>{failure}</MessageBarBody>
          </MessageBar>
        </div>
      )}
      {detail && (
        <div className={styles.body}>
          <Surface size="small">
            <Section label="Outcome" title="Outcome">
              <p className={styles.headline}>{conclusion ? outcomeOf(conclusion) : NO_CONCLUSION}</p>
              <p className={styles.small}>{OUTCOME_NOTE}</p>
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
                rows={testRows(detail.tests, (testId, part) => nav.result(experimentId, testId, part))}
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
            <Button onClick={() => nav.tests(experimentId)}>All tests of this experiment</Button>
          </div>
        </div>
      )}
    </div>
  )
}
