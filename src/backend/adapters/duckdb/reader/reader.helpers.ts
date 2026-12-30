import type {
  AuthorAnalysis,
  AuthorCategory,
  AuthorHeadline,
  ObservabilityFilter
} from '../../../ports/observability-reader'
import {
  BREAKDOWN_REQUEST,
  BREAKDOWN_SUGGESTION,
  BREAKDOWN_SUM,
  CORRECTION_STEP,
  DIMENSION_COLUMNS,
  FIRST_SEEN,
  PICTURES,
  PICTURES_KEPT,
  PICTURES_UNKNOWN
} from './reader.constants'
import type { QueryValues } from './reader.types'

/** The values of the common query parameters, null for each one left out. */
export function filterValues(filter: ObservabilityFilter): QueryValues {
  return {
    from: filter.from ?? null,
    to: filter.to ?? null,
    step: filter.step ?? null,
    model: filter.model ?? null,
    documentKey: filter.documentKey ?? null,
    promptVersion: filter.promptVersion ?? null,
    caseName: filter.case ?? null,
    category: filter.category ?? null,
    severity: filter.severity ?? null,
    analysis: filter.analysis ?? null,
    correctionStep: CORRECTION_STEP
  }
}

/** The query of steps with `PICTURES` read from the file: the side table when the file has it, null when it does not. */
export function stepsQuery(query: string, kept: boolean): string {
  return query.replace(PICTURES, () => (kept ? PICTURES_KEPT : PICTURES_UNKNOWN))
}

/** Keeps the values the query names: DuckDB refuses a value for a parameter the query does not have. */
export function valuesFor(sql: string, values: QueryValues): QueryValues {
  return Object.fromEntries(Object.entries(values).filter(([name]) => new RegExp(`\\$${name}\\b`).test(sql)))
}

/** The query of a breakdown by `dimension`: the requests and the suggestions, added up per value. */
export function breakdownQuery(dimension: keyof typeof DIMENSION_COLUMNS): string {
  const { span, suggestion } = DIMENSION_COLUMNS[dimension]
  const rows = [
    ...(span === null ? [] : [BREAKDOWN_REQUEST.replace('KEY', () => span)]),
    BREAKDOWN_SUGGESTION.replace('KEY', () => suggestion)
  ]
  return BREAKDOWN_SUM.replace('ROWS', () => rows.join('\nUNION ALL'))
}

/** The query for when each value of `dimension` was first seen; a case has no request, so no query. */
export function firstSeenQuery(dimension: keyof typeof DIMENSION_COLUMNS): string | undefined {
  const { span } = DIMENSION_COLUMNS[dimension]
  return span === null ? undefined : FIRST_SEEN.replace('KEY', () => span)
}

/**
 * The period of the same length just before the filter's, or nothing when the filter leaves out `from` or
 * `to`. The other filters stay.
 */
export function previousPeriod(filter: ObservabilityFilter): ObservabilityFilter | undefined {
  if (filter.from === undefined || filter.to === undefined) return undefined
  const from = Date.parse(filter.from)
  const length = Date.parse(filter.to) - from
  return { ...filter, from: new Date(from - length).toISOString(), to: new Date(from).toISOString() }
}

/** A suggestion's stored JSON text as the object it holds, with the final proposal the author decided on when there is one. */
export function parseBody(body: string, proposalText?: string | null): Record<string, unknown> {
  const parsed = JSON.parse(body) as Record<string, unknown>
  if (proposalText === null || proposalText === undefined || !('suggestedText' in parsed)) return parsed
  return { ...parsed, suggestedText: proposalText }
}

/** The two figures a period is summed up by, from its categories and its analyses. */
export function authorHeadline(categories: AuthorCategory[], analyses: AuthorAnalysis[]): AuthorHeadline {
  const accepted = categories.reduce((total, row) => total + row.accepted, 0)
  const reviewed = accepted + categories.reduce((total, row) => total + row.rejected, 0)
  const words = analyses.reduce((total, row) => total + row.words, 0)
  const suggestions = analyses.reduce((total, row) => total + row.suggestions, 0)
  return {
    acceptedShare: reviewed === 0 ? null : accepted / reviewed,
    suggestionsPerThousandWords: words === 0 ? null : (suggestions / words) * 1000
  }
}
