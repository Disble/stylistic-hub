import { Button, MessageBar, MessageBarBody } from '@fluentui/react-components'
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
import { LIST_CRUMB, QUESTION, RESULTS_PENDING, WAITING, useStyles } from './experiment-page.constants'
import { metaOf } from './experiment-page.helpers'
import type { ExperimentPageProps } from './experiment-page.types'
import { TestsContent } from './TestsContent'

/**
 * One experiment as three steps: the problem it starts from, its tests (the canvas the agent places its cards on, and
 * where the author starts each planned test) and its results, shown from the first finished test on and where the
 * session is closed. Everything is read from the server, and read again while a test runs, so leaving and coming back
 * finds the experiment as it was.
 */
export function ExperimentPage({
  id,
  onBack,
  onOpenCanvas,
  onOpenAnalysis,
  onOpenPart,
  onOpenResult,
  onOpenTests
}: ExperimentPageProps) {
  const styles = useStyles()
  const header = useHeaderStyles()
  const { detail, load } = useExperiment(id)
  const starting = useStartTest(load.retry)
  const { cards } = useCanvas(id, false)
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
            cards={cards}
            starting={starting}
            onOpenCanvas={onOpenCanvas}
            onOpenPart={onOpenPart}
          />
        </ExperimentStep>
        <ExperimentStep number={3} title="Results" status={results ? 'done' : 'pending'} last>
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
