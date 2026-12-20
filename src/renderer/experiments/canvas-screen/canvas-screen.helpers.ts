import type { CanvasCard, ExperimentDetail } from '../../../shared/bridge'
import { formatCost, formatDay, formatMoment } from '../../metrics/format'
import { spentOf, startedOf, testsOf } from '../experiment-figures'
import { changeLine } from '../test-card'
import { HOW_TO_MOVE, ROW_LABEL_GAP } from './canvas-screen.constants'
import type { RowLabel } from './canvas-screen.types'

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

/** The test a card is about, when it is one of the cards a test's row is made of. */
function testOfCard(card: CanvasCard): string | undefined {
  return 'testId' in card.data ? card.data.testId : undefined
}

/**
 * The label over each test's row of cards: the day, the part and the change, all read from the stored test, placed
 * over the row's first card. A row whose test the experiment no longer holds has none.
 */
export function rowLabelsOf(cards: CanvasCard[], tests: ExperimentDetail['tests']): RowLabel[] {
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
