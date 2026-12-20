import type { ExperimentDetail } from '../../../shared/bridge'
import { formatCost, formatMoment } from '../../metrics/format'
import { spentOf, startedOf, testsOf } from '../experiment-figures'
import { HOW_TO_MOVE } from './canvas-screen.constants'

/** The line under the canvas's title: where the experiment is, when the canvas last changed, what it spent. */
export function canvasMetaOf({ state, updatedAt, tests }: ExperimentDetail, cards: number): string {
  const closed = state === 'closed'
  if (cards === 0 && tests.length === 0)
    return 'Step 2 of 3 · no tests yet. Your agent places its cards here; you talk to it in its own window.'
  return [
    ...(closed ? [] : ['Step 2 of 3']),
    `Saved · ${formatMoment(updatedAt)}`,
    `${testsOf(startedOf(tests))} run`,
    `${formatCost(spentOf(tests))} ${closed ? 'in total' : 'so far'}`
  ]
    .join(' · ')
    .concat(`. ${HOW_TO_MOVE}`)
}
