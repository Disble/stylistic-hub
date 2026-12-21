import type { ExperimentTest } from '../../../shared/bridge'
import type { Cell, ExploreRow } from '../../metrics/explore-view/explore-table'
import { formatCost, formatMoment } from '../../metrics/format'
import { changeLine } from '../test-card'
import { READING_WORDS, isSpanTest, recordLabel, totalsOf } from '../test-verdict'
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

/** What a span test changes: the recorded step or request it sends again and how many edits it makes. */
function spanChange(test: ExperimentTest): string {
  const count = test.edits.length
  const edits = count === 0 ? 'no change' : `${count} ${count === 1 ? 'edit' : 'edits'}`
  return `${recordLabel(test)} · ${edits}`
}

/** The attempt cell: the way into the result when the test is done, else its name alone. */
function attemptCell(
  test: ExperimentTest,
  name: string,
  open: (testId: string, part: number | 'all') => void
): Cell {
  if (test.state !== 'done') return { kind: 'note', text: name, strong: true }
  const part = isSpanTest(test) || test.parts.length !== 1 ? 'all' : 0
  return { kind: 'link', text: name, onOpen: () => open(test.id, part) }
}

/** A span test's row: the recorded step, placeholders for the suggestion counts and the cost, and no verdict. */
function spanRow(
  test: ExperimentTest,
  name: string,
  open: (testId: string, part: number | 'all') => void
): ExploreRow {
  const { result } = test
  return {
    key: test.id,
    cells: [
      attemptCell(test, name, open),
      {
        kind: 'note',
        text: spanChange(test),
        note: formatMoment(test.finishedAt ?? test.createdAt)
      },
      result ? '—' : { kind: 'muted', text: test.state },
      '—',
      '—',
      result ? formatCost(result.cost) : '—'
    ]
  }
}

/** A part test's row: what changed, the watched point and the suggestion counts read against the record. */
function partRow(
  test: ExperimentTest,
  name: string,
  open: (testId: string, part: number | 'all') => void
): ExploreRow {
  const { result } = test
  const all = result && totalsOf(result.parts)
  const label = result?.parts.length === 1 ? result.parts[0]!.comparison.label : null
  return {
    key: test.id,
    cells: [
      attemptCell(test, name, open),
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
}

/** The rows of the tests: every test with its numbers, in the order they ran; a done test leads into its result screens. */
export function testRows(
  tests: ExperimentTest[],
  open: (testId: string, part: number | 'all') => void
): ExploreRow[] {
  return tests.map((test, index) => {
    const name = `Test ${index + 1}${test.parts.length > 1 ? ` · ${test.parts.length} parts` : ''}`
    return isSpanTest(test) ? spanRow(test, name, open) : partRow(test, name, open)
  })
}
