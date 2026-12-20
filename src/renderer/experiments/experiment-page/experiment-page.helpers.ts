import type { ExperimentDetail } from '../../../shared/bridge'
import { formatCost, formatMoment } from '../../metrics/format'
import { spentOf, startedOf, testsOf } from '../experiment-figures'

/** The line under the title: when it started, where it stands and what its tests have spent. */
export function metaOf({ state, createdAt, updatedAt, tests }: ExperimentDetail): string {
  const closed = state === 'closed'
  return [
    `Started ${formatMoment(createdAt)}`,
    ...(closed ? [`closed ${formatMoment(updatedAt)}`] : ['step 2 of 3']),
    `${testsOf(startedOf(tests))} run`,
    `${formatCost(spentOf(tests))} ${closed ? 'in total' : 'so far'}`
  ].join(' · ')
}
