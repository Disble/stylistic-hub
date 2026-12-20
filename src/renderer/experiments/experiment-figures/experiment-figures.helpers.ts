import type { ExperimentTest } from '../../../shared/bridge'
import { formatCost, formatMoment } from '../../metrics/format'

/** `1 test`, `2 tests`. */
export function testsOf(count: number): string {
  return `${count} ${count === 1 ? 'test' : 'tests'}`
}

/** What the finished tests spent, in dollars. */
export function spentOf(tests: ExperimentTest[]): number {
  return tests.reduce((total, { result }) => total + (result?.cost ?? 0), 0)
}

/** How many tests were started: running, done or failed. */
export function startedOf(tests: ExperimentTest[]): number {
  return tests.filter(({ state }) => state !== 'planned').length
}

/** `2 tests run · $0.18 · last change Dec 19, 22:40`. */
export function summaryOf(tests: ExperimentTest[], updatedAt: string): string {
  return `${testsOf(startedOf(tests))} run · ${formatCost(spentOf(tests))} · last change ${formatMoment(updatedAt)}`
}
