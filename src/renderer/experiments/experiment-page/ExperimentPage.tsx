import { Button, MessageBar, MessageBarBody } from '@fluentui/react-components'
import { DatasetHeader } from '../../datasets/dataset-header'
import { useHeaderStyles } from '../../metrics/explore-view/header-styles'
import { StatePill } from '../../ui/state-pill'
import { ServerWaiting } from '../../ui/server-waiting'
import { conclusionOf, outcomeOf } from '../experiment-figures'
import { ExperimentStep } from '../experiment-step'
import { ProblemStep } from '../problem-step'
import { TestsStep, WaitingForAgent } from '../tests-step'
import { useCanvas } from '../use-canvas'
import { useExperiment } from '../use-experiment'
import { useStartTest } from '../use-start-test'
import { LIST_CRUMB, RESULTS_CLOSED, RESULTS_PENDING, WAITING, useStyles } from './experiment-page.constants'
import { metaOf } from './experiment-page.helpers'
import type { ExperimentPageProps } from './experiment-page.types'

/**
 * One experiment as three steps: the problem it starts from, its tests (the canvas the agent places its cards on, and
 * where the author starts each planned test) and its results. Everything is read from the server, and read again while a test runs, so leaving and coming back finds
 * the experiment as it was.
 */
export function ExperimentPage({
  id,
  onBack,
  onOpenCanvas,
  onOpenAnalysis,
  onOpenReport,
  onOpenTests
}: ExperimentPageProps) {
  const styles = useStyles()
  const header = useHeaderStyles()
  const { detail, load } = useExperiment(id)
  const starting = useStartTest(load.retry)
  const { cards } = useCanvas(id, false)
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
  const conclusion = conclusionOf(cards)
  return (
    <div className={header.screen}>
      <DatasetHeader
        crumbs={[{ label: LIST_CRUMB, onOpen: onBack }, { label: detail.name }]}
        title={detail.name}
        description={
          <span className={styles.meta}>
            <StatePill text={closed ? 'Closed' : 'In progress'} tone={closed ? 'success' : 'brand'} />
            <span>{metaOf(detail)}</span>
          </span>
        }
      />
      <div className={styles.steps}>
        <ExperimentStep number={1} title="The problem" status="done">
          <ProblemStep problem={detail.problem} onOpenAnalysis={onOpenAnalysis} />
        </ExperimentStep>
        <ExperimentStep number={2} title="Tests" status={closed ? 'done' : 'current'}>
          {!closed && detail.tests.length === 0 && (cards ?? []).length === 0 ? (
            <WaitingForAgent name={detail.name} cards={cards} onOpenCanvas={onOpenCanvas} />
          ) : (
            <TestsStep
              tests={detail.tests}
              updatedAt={detail.updatedAt}
              starting={starting}
              cards={cards}
              onOpenCanvas={onOpenCanvas}
            />
          )}
        </ExperimentStep>
        <ExperimentStep number={3} title="Results" status={closed ? 'done' : 'pending'} last>
          {closed ? (
            <>
              <p className={styles.kept}>{conclusion ? outcomeOf(conclusion) : RESULTS_CLOSED}</p>
              <div className={styles.buttons}>
                <Button appearance="primary" onClick={onOpenReport}>
                  Open report
                </Button>
                <Button onClick={onOpenTests}>All tests of this experiment</Button>
              </div>
            </>
          ) : (
            <p className={styles.quiet}>{RESULTS_PENDING}</p>
          )}
        </ExperimentStep>
      </div>
    </div>
  )
}
