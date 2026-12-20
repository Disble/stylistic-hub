import { formatCount, formatLocalDay, formatMoment } from '../../metrics/format'
import { rowName } from '../../metrics/metrics-breakdown'
import { BEFORE_RECORD } from '../../metrics/explore-view/explore-lists'
import type { ExploreRow } from '../../metrics/explore-view/explore-table'
import type { OpenedAnalysis } from '../DatasetsScreen/datasets-screen.types'
import { PART_STEPS, REQUIRED_STEPS, partsOf, stepLabel } from '../recorded-parts'
import { NOTES } from './datasets-list.constants'
import type { DatasetsPage, RecordedAnalysisItem, Usability } from './datasets-list.types'

/** `A`, `A and B`, `A, B and C`. */
function joined(names: string[]): string {
  return names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`
}

/**
 * Whether a test can be made of the analysis: every part it has holds the steps a replay reads, and the record
 * holds all the parts the analysis had. When not, what is missing, and where the analysis failed if it did.
 */
function usabilityOf({ item, detail }: RecordedAnalysisItem): Usability {
  const parts = detail ? partsOf(detail).filter((part) => part.spans.length > 0) : []
  const seen = new Set(parts.flatMap((part) => part.spans.map((span) => span.step)))
  const steps = PART_STEPS.filter((step) => seen.has(step.key)).length
  if (parts.length === 0)
    return {
      usable: false,
      steps,
      notes: [NOTES.none, ...(item.startedAt === null ? [NOTES.beforeRecord] : [])]
    }
  const incomplete = parts.findIndex((part) =>
    REQUIRED_STEPS.some((step) => !part.spans.some((span) => span.step === step))
  )
  if (incomplete < 0 && parts.length >= item.parts) return { usable: true, steps, notes: [] }
  const where = incomplete < 0 ? parts.length : incomplete
  const missing = REQUIRED_STEPS.filter(
    (step) => incomplete < 0 || !parts[incomplete]!.spans.some((span) => span.step === step)
  )
  const lost =
    incomplete < 0
      ? 'Some parts were not recorded.'
      : `${joined(missing.map(stepLabel))} ${missing.length === 1 ? 'was' : 'were'} not recorded.`
  return {
    usable: false,
    steps,
    notes: [lost, ...(item.status === 'failed' ? [`The analysis failed at part ${where + 1}.`] : [])]
  }
}

/** How many of the page's analyses can be opened. */
function openableOf(page: DatasetsPage): number {
  return page.items.filter((entry) => usabilityOf(entry).usable).length
}

/** The line over the table: how many analyses the record holds, of which the page shows some, and how many open. */
export function summaryLine(page: DatasetsPage): string {
  const shown = page.items.length < page.total ? `${page.items.length} of ${page.total}` : String(page.total)
  return `${shown} recorded ${page.total === 1 ? 'analysis' : 'analyses'} · ${openableOf(page)} can be opened`
}

/** The rows of the table: an analysis that can be opened has its button, any other is set aside with the reason. */
export function rowsOf(page: DatasetsPage, open: (analysis: OpenedAnalysis) => void): ExploreRow[] {
  return page.items.map((entry) => {
    const { item } = entry
    const usability = usabilityOf(entry)
    const moment = item.startedAt ? formatMoment(item.startedAt) : BEFORE_RECORD
    const title = rowName('document', item.documentKey, item.documentTitle)
    const undecided = item.suggestions - item.accepted - item.rejected
    const text = (value: string) => (usability.usable ? value : ({ kind: 'muted', text: value } as const))
    return {
      key: item.analysisId,
      cells: [
        text(title),
        text(moment),
        text(formatCount(item.parts)),
        text(formatCount(item.suggestions)),
        text(`${item.accepted} accepted · ${item.rejected} rejected · ${undecided} undecided`),
        usability.usable
          ? { kind: 'status', text: `All ${usability.steps} steps`, tone: 'success', round: true }
          : {
              kind: 'status',
              text: 'Not usable',
              tone: 'danger',
              round: false,
              strong: true,
              notes: usability.notes
            },
        usability.usable
          ? {
              kind: 'action',
              text: 'Open',
              onOpen: () =>
                open({
                  analysisId: item.analysisId,
                  title,
                  moment,
                  day: item.startedAt ? formatLocalDay(item.startedAt) : BEFORE_RECORD
                })
            }
          : { kind: 'muted', text: 'Cannot be opened' }
      ]
    }
  })
}

/** Reads the newest analyses and, for each the record has steps of, the steps themselves: what tells whether it can be opened. */
export async function readPage(): Promise<DatasetsPage> {
  const { items, total } = await window.hub.observability.analyses({})
  const details = await Promise.all(
    // An analysis kept from before the record has no steps, and asking for them is an error.
    items.map((item) =>
      item.startedAt === null ? undefined : window.hub.observability.analysis(item.analysisId)
    )
  )
  return { total, items: items.map((item, index) => ({ item, detail: details[index] })) }
}
