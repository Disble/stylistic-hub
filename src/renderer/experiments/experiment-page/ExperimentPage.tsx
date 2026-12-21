import { Button, MessageBar, MessageBarBody } from '@fluentui/react-components'
import { useState } from 'react'
import { DatasetHeader } from '../../datasets/dataset-header'
import { useHeaderStyles } from '../../metrics/explore-view/header-styles'
import { StatePill } from '../../ui/state-pill'
import { ServerWaiting } from '../../ui/server-waiting'
import { ExperimentStep } from '../experiment-step'
import { ProblemStep } from '../problem-step'
import { ReportSections } from '../report-page'
import { useCanvas } from '../use-canvas'
import { useExperiment } from '../use-experiment'
import { useFinishSession } from '../use-finish-session'
import { useStartTest } from '../use-start-test'
import type { StepView } from '../tests-step'
import { LIST_CRUMB, QUESTION, RESULTS_PENDING, WAITING, useStyles } from './experiment-page.constants'
import { metaOf } from './experiment-page.helpers'
import type { ExperimentPageProps } from './experiment-page.types'
import { TestsContent } from './TestsContent'

/**
 * One experiment as three steps: the problem it starts from, its tests (the list and the canvas of the cards the agent
 * places, where the author starts each planned test) and its results, shown from the first finished test on and where
 * the session is closed. Everything is read from the server, and read again every few seconds while the page is open,
 * so a test the agent plans or a card it places appears in either view of step 2 and in the results without the author
 * leaving; both views read the same two reads and nothing stops being polled until the page unmounts.
 */
export function ExperimentPage({
  id,
  onBack,
  onOpenAnalysis,
  onOpenPart,
  onOpenResult,
  onOpenTests
}: ExperimentPageProps) {
  const styles = useStyles()
  const header = useHeaderStyles()
  // The list is the view step 2 opens on. The agent can plan a test or place a card while either view is shown, so the
  // page polls the experiment and its cards for as long as it is mounted; both views read these same hooks, never a
  // second poll of their own, and each poll is cleaned up on unmount.
  const [testsView, setTestsView] = useState<StepView>('list')
  const { detail, load } = useExperiment(id, true)
  const starting = useStartTest(load.retry)
  const canvas = useCanvas(id, true)
  const { cards } = canvas
  const ending = useFinishSession(id, load.retry)
  if (load.waiting) return <ServerWaiting label={WAITING} />
  if (!detail)
    return (
      <div className={header.screen}>
        <DatasetHeader crumbs={[{ label: LIST_CRUMB, onOpen: onBack }]} title="Experiment" description="" />
        <div className={styles.notices}>
          <MessageBar intent="error">
            <MessageBarBody>{load.error}</MessageBarBody>
          </MessageBar>
        </div>
      </div>
    )

  const closed = detail.state === 'closed'
  const results = closed || detail.tests.some(({ state }) => state === 'done')
  const closing = closed ? undefined : (
    <Button appearance="primary" disabled={ending.finishing} onClick={ending.finish}>
      Finish session
    </Button>
  )
  return (
    <div className={header.screen}>
      <DatasetHeader
        crumbs={[{ label: LIST_CRUMB, onOpen: onBack }, { label: detail.name }]}
        title={detail.name}
        description={
          <span className={styles.lines}>
            <span className={styles.question}>
              <span className={styles.questionLabel}>{QUESTION.label}</span>
              <span className={detail.question === null ? styles.noQuestion : styles.questionText}>
                {detail.question ?? QUESTION.missing}
              </span>
            </span>
            <span className={styles.meta}>
              <StatePill text={closed ? 'Closed' : 'In progress'} tone={closed ? 'success' : 'brand'} />
              <span>{metaOf(detail)}</span>
            </span>
          </span>
        }
      />
      <div className={styles.steps}>
        <ExperimentStep number={1} title="The problem" status="done">
          <ProblemStep problem={detail.problem} onOpenAnalysis={onOpenAnalysis} />
        </ExperimentStep>
        <ExperimentStep number={2} title="Tests" status={closed ? 'done' : 'current'}>
          <TestsContent
            detail={detail}
            canvas={canvas}
            starting={starting}
            view={testsView}
            onView={setTestsView}
            onOpenPart={onOpenPart}
          />
        </ExperimentStep>
        <ExperimentStep
          number={3}
          title="Results"
          status={closed ? 'done' : results ? 'available' : 'pending'}
          last
        >
          {results ? (
            <div className={styles.results}>
              <ReportSections
                detail={detail}
                cards={cards}
                onOpenTest={onOpenResult}
                onOpenTests={onOpenTests}
                actions={closing}
              />
            </div>
          ) : (
            <>
              <p className={styles.quiet}>{RESULTS_PENDING}</p>
              {closing && <div className={styles.buttons}>{closing}</div>}
            </>
          )}
          {ending.error && (
            <MessageBar intent="error">
              <MessageBarBody>{ending.error}</MessageBarBody>
            </MessageBar>
          )}
        </ExperimentStep>
      </div>
    </div>
  )
}
