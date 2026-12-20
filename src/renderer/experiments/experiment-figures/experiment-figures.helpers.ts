import type { ColumnFlag, ExploreColumn } from '../../metrics/explore-view/explore-table'
import type { CanvasCard, ExperimentTest } from '../../../shared/bridge'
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

/** The newest card of a kind on a canvas; nothing when there is none. */
function newestOf<K extends CanvasCard['kind']>(cards: CanvasCard[] | undefined, kind: K) {
  return cards?.findLast((card): card is Extract<CanvasCard, { kind: K }> => card.kind === kind)
}

/** What the experiment kept: the newest Conclusion card, which is what the agent wrote when the author closed it. */
export function conclusionOf(cards: CanvasCard[] | undefined) {
  return newestOf(cards, 'conclusion')
}

/** The requirements of the experiment: the newest Requirements card. */
export function requirementsOf(cards: CanvasCard[] | undefined) {
  return newestOf(cards, 'requirements')
}

/** What an experiment kept as a line: the headline the agent wrote, with `Kept:` in front unless it already says so. */
export function keptLine(headline: string): string {
  return /^kept\b/i.test(headline) ? headline : `Kept: ${headline}`
}

/** What the experiment kept and why, as one sentence the final report and the results step open with. */
export function outcomeOf(conclusion: NonNullable<ReturnType<typeof conclusionOf>>): string {
  const kept = keptLine(conclusion.data.headline)
  return `${/[.!?]$/.test(kept) ? kept : `${kept}.`} ${conclusion.data.text}`
}

/** The columns of a table from one line each: key, title, share of the width, and the flag the column has, if any. */
export function columnsOf(
  specs: readonly (readonly [key: string, label: string, width: string, flag?: ColumnFlag])[]
): ExploreColumn[] {
  return specs.map(([key, label, width, flag]) => ({ key, label, width, flags: flag ? [flag] : [] }))
}
