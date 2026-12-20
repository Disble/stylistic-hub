import type { ExperimentTest } from '../../../shared/bridge'
import type { Cell, ExploreRow } from '../../metrics/explore-view/explore-table'
import { formatCost, formatMoment } from '../../metrics/format'
import { changeLine } from '../test-card'
import { READING_WORDS, totalsOf } from '../test-verdict'
import type { requirementsOf } from '../experiment-figures'

/** A requirement's result as a cell: the card's `met` says it was met or not, and a requirement not measured has none. */
function resultCell(met: boolean | undefined): Cell {
  if (met === undefined) return { kind: 'status', text: 'Not measured', tone: 'neutral', round: true }
  return met
    ? { kind: 'status', text: 'Met', tone: 'success', round: true }
    : { kind: 'status', text: 'Not met', tone: 'danger', round: false }
}

/** The rows of the requirements: each one's words and its result. */
export function requirementRows(card: ReturnType<typeof requirementsOf>): ExploreRow[] {
  return (card?.data.items ?? []).map(({ text, met }, index) => ({
    key: String(index),
    cells: [text, resultCell(met)]
  }))
}

/** What a test did to the failure it watched, in two words; none for a test with no watched point. */
function watchedWords(test: ExperimentTest): string {
  const watched = test.result?.parts
    .map(({ comparison }) => comparison.watched)
    .filter((entry) => entry !== null)
  if (!watched || watched.length === 0) return 'No watched point'
  return watched.some(({ repeated }) => repeated) ? 'Failure present' : 'Did not repeat'
}

/** The rows of the tests: every test with its numbers, in the order they ran; a done test leads into its result screens. */
export function testRows(
  tests: ExperimentTest[],
  open: (testId: string, part: number | 'all') => void
): ExploreRow[] {
  return tests.map((test, index) => {
    const { result } = test
    const all = result && totalsOf(result.parts)
    const label = result?.parts.length === 1 ? result.parts[0]!.comparison.label : null
    const name = `Test ${index + 1}${test.parts.length > 1 ? ` · ${test.parts.length} parts` : ''}`
    return {
      key: test.id,
      cells: [
        test.state === 'done'
          ? { kind: 'link', text: name, onOpen: () => open(test.id, test.parts.length === 1 ? 0 : 'all') }
          : { kind: 'note', text: name, strong: true },
        { kind: 'note', text: changeLine(test.edits), note: formatMoment(test.finishedAt ?? test.createdAt) },
        all ? watchedWords(test) : { kind: 'muted', text: test.state },
        all
          ? {
              kind: 'note',
              text: `${all.acceptedLost} of ${all.accepted}`,
              ...(label && { note: READING_WORDS[label] })
            }
          : '—',
        all ? String(all.totalNow) : '—',
        result ? formatCost(result.cost) : '—'
      ]
    }
  })
}
