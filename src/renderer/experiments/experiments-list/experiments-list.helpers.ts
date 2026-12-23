import type { ExperimentSummary } from '../../../shared/bridge'
import type { ExploreRow } from '../../metrics/explore-view/explore-table'
import { formatCost } from '../../metrics/format'
import { keptLine, testsOf } from '../experiment-figures'

/** Where an experiment stands among its three steps: an open one is at its tests, a closed one at its results. */
function stepOf({ state }: ExperimentSummary): string {
  return state === 'closed' ? '3 of 3 · Results' : '2 of 3 · Tests'
}

/** The small line under the step: what a closed experiment kept; for an open one, how many tests ran and how many wait for the author. */
function noteOf({ state, testsRun, planned, kept }: ExperimentSummary): string | undefined {
  if (state === 'closed') return kept === null ? undefined : keptLine(kept)
  const parts = [
    ...(testsRun > 0 ? [`${testsOf(testsRun)} run`] : []),
    ...(planned > 0 ? [`${planned} waiting for your OK`] : [])
  ]
  return parts.length > 0 ? parts.join(' · ') : 'No test planned yet'
}

/** The line over the table: how many experiments there are and how many are still open. */
export function summaryLine(list: ExperimentSummary[]): string {
  const open = list.filter(({ state }) => state === 'open').length
  return `${list.length} ${list.length === 1 ? 'experiment' : 'experiments'} · ${open} in progress`
}

/** The rows of the table, each with the button that opens its experiment; the open ones have the filled button. */
export function rowsOf(list: ExperimentSummary[], open: (experimentId: string) => void): ExploreRow[] {
  return list.map((experiment) => {
    const closed = experiment.state === 'closed'
    const note = noteOf(experiment)
    return {
      key: experiment.id,
      cells: [
        { kind: 'note', text: experiment.name, strong: true },
        closed
          ? { kind: 'pill', text: 'Closed', tone: 'success' }
          : { kind: 'pill', text: 'In progress', tone: 'brand' },
        { kind: 'note', text: stepOf(experiment), ...(note && { note }) },
        String(experiment.testsRun),
        formatCost(experiment.cost),
        { kind: 'action', text: 'Open', primary: !closed, onOpen: () => open(experiment.id) }
      ]
    }
  })
}
