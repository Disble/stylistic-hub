import { formatCost, formatCount, formatDuration, formatMoment, formatRowTokens } from '../../format'
import { rowName } from '../../metrics-breakdown'
import type {
  ObservabilityAnalysisItem,
  ObservabilityRequestItem,
  ObservabilitySuggestionItem
} from '../../../../shared/bridge'
import type { Cell, ChangeCell, ExploreColumn, ExploreRow, LinkCell } from '../explore-table'
import { BEFORE_RECORD, DECISIONS, NO_FIGURE, STATUSES } from './explore-lists.constants'
import type { ColumnSample, ExplorePage, OpenAnalysis } from './explore-lists.types'

/** The first cell of a row: when it happened, opening its analysis when it has one. */
function when(instant: string | null, analysisId: string | null, open: OpenAnalysis): LinkCell {
  const text = instant ? formatMoment(instant) : BEFORE_RECORD
  return analysisId ? { kind: 'link', text, onOpen: () => open(analysisId, text) } : { kind: 'link', text }
}

/** The document of a row, by its title or else by the start of its key, and the part when it has one: parts count from 1. */
function document(
  item: { documentKey: string | null; documentTitle: string | null },
  part: number | null = null
): string {
  const name = rowName('document', item.documentKey, item.documentTitle)
  return part === null ? name : `${name} · part ${part + 1}`
}

/** A row of the Analyses list. An analysis kept from before the record has no time and no figures but its suggestions. */
function analysisRow(item: ObservabilityAnalysisItem, open: OpenAnalysis): ExploreRow {
  const counted = item.startedAt !== null
  const figure = (value: string): Cell => (counted ? value : NO_FIGURE)
  const known = item.status ? STATUSES[item.status] : undefined
  return {
    key: item.analysisId,
    cells: [
      when(item.startedAt, item.analysisId, open),
      known ? { kind: 'status', ...known } : NO_FIGURE,
      document(item),
      figure(formatCount(item.parts)),
      figure(formatCount(item.requests)),
      figure(formatRowTokens(item.tokens)),
      figure(formatCost(item.cost)),
      formatCount(item.suggestions),
      formatCount(item.accepted),
      formatCount(item.rejected),
      figure(formatDuration(item.durationMs))
    ]
  }
}

/** A row of the Model calls list. */
function requestRow(item: ObservabilityRequestItem, open: OpenAnalysis): ExploreRow {
  return {
    key: item.id,
    cells: [
      when(item.startedAt, item.analysisId, open),
      document(item, item.part),
      item.preview ?? NO_FIGURE,
      formatDuration(item.durationMs),
      formatRowTokens(item.tokens),
      formatCost(item.cost),
      formatCount(item.suggestions),
      formatCount(item.rejected)
    ]
  }
}

/**
 * What a suggestion says, read from its body. A replacement keeps the text it replaces in its `anchor` and the new
 * text in its `suggestedText`; its `justification` is the reason, and a comment has no replacement.
 */
export function readBody(body: ObservabilitySuggestionItem['body']): {
  from: string | undefined
  to: string | undefined
  why: string | undefined
} {
  const text = (value: unknown) => (typeof value === 'string' ? value : undefined)
  return { from: text(body.anchor), to: text(body.suggestedText), why: text(body.justification) }
}

/** What a suggestion changes: the replacement, or for a comment the reason it gives. */
function change(body: ObservabilitySuggestionItem['body']): ChangeCell | string {
  const { from, to, why } = readBody(body)
  if (from !== undefined && to !== undefined) return { kind: 'change', from, to }
  return why ?? NO_FIGURE
}

/** A row of the Suggestions list. */
function suggestionRow(item: ObservabilitySuggestionItem, open: OpenAnalysis): ExploreRow {
  return {
    key: item.id,
    cells: [
      when(item.suggestedAt, item.analysisId, open),
      item.case ? rowName('case', item.case) : NO_FIGURE,
      change(item.body),
      { kind: 'status', ...DECISIONS[item.decision ?? 'none'] },
      item.step ? rowName('step', item.step) : NO_FIGURE,
      document(item, item.part)
    ]
  }
}

/** The rows of a page ready to draw; opening a row's time asks `open` for its analysis. */
export function buildRows(page: ExplorePage, open: OpenAnalysis): ExploreRow[] {
  if (page.list === 'analyses') return page.items.map((item) => analysisRow(item, open))
  if (page.list === 'requests') return page.items.map((item) => requestRow(item, open))
  return page.items.map((item) => suggestionRow(item, open))
}

/** A page with the items of `next` after its own; `next` is the page that follows it in the same list. */
export function appendPage(page: ExplorePage, next: ExplorePage): ExplorePage {
  return { ...next, items: [...page.items, ...next.items] } as ExplorePage
}

/** The columns of a list as the table draws them. */
export function columnsOf(samples: ColumnSample[]): ExploreColumn[] {
  return samples.map(([key, label, width, ...flags]) => ({ key, label, width, flags }))
}
