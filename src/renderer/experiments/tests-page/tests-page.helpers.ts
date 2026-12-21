import type { ExperimentDetail, ExperimentTest } from '../../../shared/bridge'
import type { Cell, ExploreRow } from '../../metrics/explore-view/explore-table'
import { formatCost, formatMoment } from '../../metrics/format'
import { rowName } from '../../metrics/metrics-breakdown'
import { startedOf } from '../problem-analysis/problem-analysis.helpers'
import { partLabel } from '../result-page/result-page.helpers'
import { changeLine } from '../test-card'
import { isSpanTest, recordLabel, testVerdict } from '../test-verdict'
import { MARKS } from './tests-page.constants'
import type { Sources } from './tests-page.types'

/** The verdict of a test as a cell: its sentence with the mark of how it reads. */
function verdictCell(test: ExperimentTest): Cell {
  const { sentence, tone } = testVerdict(test)
  return { kind: 'status', text: sentence, ...MARKS[tone] }
}

/** Where a test's scope is: the recorded step it sends again, or the part it replayed, with the suggestion it watched. */
function scopeCell(test: ExperimentTest, sources: Sources): Cell {
  if (isSpanTest(test)) return { kind: 'note', text: recordLabel(test) }
  const note = test.watchedSuggestionId ? `watching ${test.watchedSuggestionId.slice(0, 8)}` : 'no objective'
  const [first] = test.parts
  const source = sources[test.analysisId]
  if (test.parts.length !== 1 || !first) return { kind: 'note', text: `${test.parts.length} parts`, note }
  const text = source ? partLabel(source, first) : `Part ${first.part + 1}`
  return { kind: 'note', text: text.charAt(0).toUpperCase() + text.slice(1), note }
}

/** The rows of the table of an experiment's tests, newest first; a done test has the button that opens its result. */
export function rowsOf(
  { id, tests }: ExperimentDetail,
  sources: Sources,
  open: (experimentId: string, testId: string, part: number | 'all') => void
): ExploreRow[] {
  return [...tests].reverse().map((test) => {
    const span = isSpanTest(test)
    const source = span ? undefined : sources[test.analysisId]
    const started = source && startedOf(source)
    return {
      key: test.id,
      cells: [
        formatMoment(test.finishedAt ?? test.createdAt),
        span
          ? { kind: 'note', text: '—' }
          : {
              kind: 'note',
              text: source
                ? rowName('document', source.documentKey, source.documentTitle)
                : 'Analysis not in the record',
              ...(started && { note: `analysis of ${formatMoment(started)}` })
            },
        scopeCell(test, sources),
        changeLine(test.edits),
        verdictCell(test),
        test.result ? formatCost(test.result.cost) : '—',
        test.state === 'done'
          ? {
              kind: 'action',
              text: 'Open',
              onOpen: () => open(id, test.id, test.parts.length === 1 ? 0 : 'all')
            }
          : { kind: 'muted', text: '' }
      ]
    }
  })
}
