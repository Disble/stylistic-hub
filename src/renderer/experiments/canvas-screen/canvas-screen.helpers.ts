import type { CanvasCard, ExperimentTest } from '../../../shared/bridge'
import { formatDay } from '../../metrics/format'
import { testOfCard } from '../canvas-card'
import { changeLine } from '../test-card'
import { stepEntriesOf } from '../tests-step/tests-step.helpers'
import { FALLBACK_GAP, FALLBACK_HEIGHT, ROW_LABEL_GAP } from './canvas-screen.constants'
import type { FallbackPlace, RowLabel } from './canvas-screen.types'

/**
 * The label over each test's row of cards: the day, the part and the change, all read from the stored test, placed
 * over the row's first card. A row whose test the experiment no longer holds has none.
 */
export function rowLabelsOf(cards: CanvasCard[], tests: ExperimentTest[]): RowLabel[] {
  const labels: RowLabel[] = []
  for (const test of tests) {
    const row = cards.filter((card) => testOfCard(card) === test.id)
    if (row.length === 0) continue
    const parts = test.parts.length === 1 ? `part ${test.parts[0]!.part + 1}` : `${test.parts.length} parts`
    labels.push({
      testId: test.id,
      x: Math.min(...row.map(({ x }) => x)),
      y: Math.min(...row.map(({ y }) => y)) - ROW_LABEL_GAP,
      text: [formatDay(test.createdAt), parts, changeLine(test.edits)].join(' · ')
    })
  }
  return labels
}

/** The tests the stored cards already show as themselves: a Replay plan card, which carries their plan and start. */
function replannedTestIds(cards: readonly CanvasCard[]): Set<string> {
  return new Set(
    cards
      .filter((card) => card.kind === 'replay_plan')
      .map(testOfCard)
      .filter((id): id is string => id !== undefined)
  )
}

/**
 * Where the canonical card of each test without a Replay plan stands: in the order the tests were planned, in one
 * column from the left edge of the cards, below the lowest stored card or at the corner when there are none. The other
 * cards about a test (Progress, Result, Text before and now) report on it but cannot start it, so they do not stand
 * in for its canonical card; every stored card stays where it is.
 */
export function fallbackPlacesOf(tests: ExperimentTest[], cards: readonly CanvasCard[]): FallbackPlace[] {
  const shown = replannedTestIds(cards)
  const missing = stepEntriesOf(tests, []).flatMap((entry) =>
    entry.kind === 'test' && !shown.has(entry.test.id) ? [{ test: entry.test, number: entry.number }] : []
  )
  if (missing.length === 0) return []
  const left = cards.length === 0 ? 0 : Math.min(...cards.map(({ x }) => x))
  const top = cards.length === 0 ? 0 : Math.max(...cards.map(({ y, h }) => y + h)) + FALLBACK_GAP
  return missing.map(({ test, number }, index) => ({
    test,
    number,
    x: left,
    y: top + index * (FALLBACK_HEIGHT + FALLBACK_GAP)
  }))
}
