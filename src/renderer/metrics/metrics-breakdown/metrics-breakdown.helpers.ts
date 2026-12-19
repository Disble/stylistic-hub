import type { ObservabilityBreakdownRow, ObservabilityFilter } from '../../../shared/bridge'
import { formatChange, formatCost, formatCount, formatDay, formatPointsChange, formatTokens } from '../format'
import type { PeriodRange } from '../period'
import type { Dimension } from '../use-metrics'
import {
  CASE_NAMES,
  DIMENSIONS,
  DOCUMENT_KEY_LENGTH,
  NOTES,
  NOTHING,
  STEP_NOTE
} from './metrics-breakdown.constants'
import type { BreakdownLine, Figure, SortKey } from './metrics-breakdown.types'

/**
 * How a row of `dimension` is named: step keys as words, cases in English, a document by its title or else by the
 * start of its key, a prompt version by its step and its hash.
 */
export function rowName(
  dimension: Dimension,
  key: string | null,
  title: string | null = null,
  step: string | null = null
): string {
  if (key === null) return `No ${DIMENSIONS.find((entry) => entry.value === dimension)?.label.toLowerCase()}`
  if (dimension === 'document') return title ?? `Document ${key.slice(0, DOCUMENT_KEY_LENGTH)}`
  if (dimension === 'promptVersion') return step ? `${step} · ${key}` : key
  if (dimension === 'case') return CASE_NAMES[key] ?? key
  if (dimension !== 'step') return key
  const words = key.replaceAll('-', ' ')
  return words.charAt(0).toUpperCase() + words.slice(1)
}

/** The figures of a breakdown row that are counted per period. */
type Figures = Pick<ObservabilityBreakdownRow, 'accepted' | 'rejected'>

/** The share of decided suggestions that were accepted, in percent; undefined when none is decided. */
function share({ accepted, rejected }: Figures): number | undefined {
  return accepted + rejected > 0 ? (accepted / (accepted + rejected)) * 100 : undefined
}

/** A figure of the model calls (`requests`, `tokens` or `cost`), or a dash for a row with no model call. */
function spend(
  row: ObservabilityBreakdownRow,
  key: 'requests' | 'tokens' | 'cost',
  write: (value: number) => string
): Figure {
  if (row.requests === 0) return NOTHING
  return { value: write(row[key]), change: row.previous ? formatChange(row[key], row.previous[key]) : '' }
}

/** The share of decided suggestions accepted, in points against the period before; a dash when none is decided. */
function accepted(row: ObservabilityBreakdownRow): Figure {
  const now = share(row)
  if (now === undefined) return NOTHING
  const { previous } = row
  const before = previous ? share(previous) : undefined
  const change = !previous ? '' : before === undefined ? 'New' : formatPointsChange(now, before)
  return { value: `${Math.round(now)}%`, change }
}

/**
 * What is written under a prompt version's name: until the day it was last used, when a newer version of its step
 * exists; or since the day it first appeared, when it is the newest version of its step and appeared inside the
 * period. A row with no prompt version has no note and is never the newer version of another row.
 */
function versionNote(
  row: ObservabilityBreakdownRow,
  rows: ObservabilityBreakdownRow[],
  range: PeriodRange
): string {
  if (row.key === null || !row.firstSeen) return ''
  const first = Date.parse(row.firstSeen)
  const replaced = rows.some(
    (other) =>
      other.key !== null &&
      other.step === row.step &&
      other.firstSeen !== null &&
      Date.parse(other.firstSeen) > first
  )
  if (replaced) return row.lastSeen ? `until ${formatDay(row.lastSeen)}` : ''
  return !range.from || first >= Date.parse(range.from) ? `since ${formatDay(row.firstSeen)}` : ''
}

/** What is written under a row's name: that a step made no model call, or the span a prompt version was used. */
function noteOf(
  dimension: Dimension,
  row: ObservabilityBreakdownRow,
  rows: ObservabilityBreakdownRow[],
  range: PeriodRange
): string {
  if (dimension === 'step' && row.requests === 0) return 'no model'
  return dimension === 'promptVersion' ? versionNote(row, rows, range) : ''
}

/** The rows of a breakdown ready to draw: each figure written, with its change against the period before. */
export function buildLines(
  dimension: Dimension,
  rows: ObservabilityBreakdownRow[],
  range: PeriodRange
): BreakdownLine[] {
  return rows.map((row) => ({
    key: row.key,
    name: rowName(dimension, row.key, row.title, row.step),
    note: noteOf(dimension, row, rows, range),
    calls: spend(row, 'requests', formatCount),
    tokens: spend(row, 'tokens', formatTokens),
    cost: spend(row, 'cost', formatCost),
    suggestions: row.suggestions > 0 ? { value: formatCount(row.suggestions), change: '' } : NOTHING,
    accepted: accepted(row),
    sort: {
      calls: row.requests > 0 ? row.requests : -1,
      tokens: row.requests > 0 ? row.tokens : -1,
      cost: row.requests > 0 ? row.cost : -1,
      suggestions: row.suggestions > 0 ? row.suggestions : -1,
      accepted: share(row) ?? -1
    }
  }))
}

/** The rows with the largest figure of `key` first; rows with nothing in that column come last. */
export function sortLines(lines: BreakdownLine[], key: SortKey): BreakdownLine[] {
  return lines.toSorted((a, b) => b.sort[key] - a.sort[key])
}

/**
 * What opening a row asks Explore to show: the period and document of the screen, and the row's value as the
 * filter of its dimension. A document row replaces the selected document; a row with no value adds nothing.
 */
export function rowFilter(
  dimension: Dimension,
  key: string | null,
  range: PeriodRange,
  documentKey: string | undefined
): ObservabilityFilter {
  const filter: ObservabilityFilter = { ...range, ...(documentKey && { documentKey }) }
  if (key === null) return filter
  if (dimension === 'document') return { ...filter, documentKey: key }
  if (dimension === 'case') return { ...filter, case: key as NonNullable<ObservabilityFilter['case']> }
  return { ...filter, [dimension]: key }
}

/** The column a dimension is sorted by when it is opened: the money, or the suggestions where there is none. */
export function defaultSort(dimension: Dimension): SortKey {
  return dimension === 'case' || dimension === 'category' || dimension === 'severity' ? 'suggestions' : 'cost'
}

/** The note under the table: how to read the dimension, and for steps how many suggestions are still pending. */
export function footnote(dimension: Dimension, pending: number): string {
  return dimension === 'step' ? `${STEP_NOTE}; ${pending} are still pending.` : NOTES[dimension]
}
