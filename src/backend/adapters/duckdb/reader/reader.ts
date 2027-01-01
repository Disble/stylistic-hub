import { existsSync } from 'node:fs'
import type {
  AnalysisQuery,
  AuthorAnalysis,
  AuthorCategory,
  AuthorWeek,
  BreakdownDimension,
  ObservabilityFilter,
  ObservabilityPage,
  ObservabilityPaging,
  ObservabilityReader,
  ObservabilityTotals,
  RecordedAnalysis,
  RecordedAnalysisDetail,
  RecordedAnalysisSuggestion,
  RecordedRequest,
  RequestSums,
  RecordedSpan,
  RecordedSuggestion,
  RequestQuery,
  SeriesRow,
  SuggestionQuery
} from '../../../ports/observability-reader'
import {
  ANALYSES,
  AUTHOR_ANALYSES,
  AUTHOR_CATEGORIES,
  AUTHOR_WEEKS,
  ANALYSES_ORDER,
  ANALYSIS_SPANS,
  ANALYSIS_SUGGESTIONS,
  PICTURES_TABLE,
  SPAN_BY_ID,
  NO_AUTHOR_FIGURES,
  NO_FIGURES,
  NO_REQUEST_SUMS,
  NO_TOTALS,
  REQUESTS,
  REQUESTS_ORDER,
  REQUESTS_SUMS,
  SERIES,
  SUGGESTIONS,
  SUGGESTIONS_ORDER,
  SUGGESTIONS_SOURCES,
  TOTALS_ANALYSES,
  TOTALS_REQUESTS,
  TOTALS_SUGGESTIONS
} from './reader.constants'
import {
  authorHeadline,
  breakdownQuery,
  filterValues,
  firstSeenQuery,
  parseBody,
  previousPeriod,
  stepsQuery,
  valuesFor
} from './reader.helpers'
import type { BreakdownRecord, DuckDbReaderDeps, QueryValues, SeenRecord } from './reader.types'

/**
 * Reads what the recorder kept, over the same open file. A read when the file does not exist answers empty
 * results and does not create it; a read that fails any other way rejects, so the caller can say so.
 */
export function createDuckDbReader({ path, file }: DuckDbReaderDeps): ObservabilityReader {
  /** The rows of a query, as objects named by the query's aliases. */
  async function rows<T>(sql: string, values: QueryValues): Promise<T[]> {
    const { connection } = await file.open()
    const result = await connection.runAndReadAll(sql, valuesFor(sql, values))
    return result.getRowObjectsJson() as unknown as T[]
  }

  /** A suggestion row with its body JSON parsed and the final proposal text in place of the initial one. */
  function stripProposal<T extends { body: string; proposalText: string | null }>(row: T) {
    const { proposalText, ...rest } = row
    return { ...rest, body: parseBody(row.body, proposalText) }
  }

  /** One page of a list and how many rows the filters leave in all. */
  async function page<T>(
    query: string,
    order: string,
    values: QueryValues,
    { limit, offset }: ObservabilityPaging
  ): Promise<ObservabilityPage<T>> {
    const paged = { ...values, limit, offset }
    const items = await rows<T>(
      `SELECT * FROM (${query}) ORDER BY ${order} LIMIT CAST($limit AS BIGINT) OFFSET CAST($offset AS BIGINT)`,
      paged
    )
    const [count] = await rows<{ total: number }>(
      `SELECT CAST(count(*) AS INTEGER) AS total FROM (${query})`,
      values
    )
    return { items, total: count?.total ?? 0 }
  }

  /** One value of the dimension, with the figures of one period. */
  async function breakdownOf(filter: ObservabilityFilter, by: BreakdownDimension) {
    return rows<BreakdownRecord>(breakdownQuery(by), filterValues(filter))
  }

  /** Whether the file has the pictures side table; once it has it, it keeps it. */
  let keptPictures = false
  async function pictures(): Promise<boolean> {
    if (!keptPictures) keptPictures = (await rows<{ one: number }>(PICTURES_TABLE, {})).length > 0
    return keptPictures
  }

  return {
    async totals(filter) {
      if (!existsSync(path)) return NO_TOTALS
      const values = filterValues(filter)
      const [requests] = await rows<Partial<ObservabilityTotals>>(TOTALS_REQUESTS, values)
      const [suggestions] = await rows<Partial<ObservabilityTotals>>(TOTALS_SUGGESTIONS, values)
      const [analyses] = await rows<Partial<ObservabilityTotals>>(TOTALS_ANALYSES, values)
      return { ...NO_TOTALS, ...requests, ...suggestions, ...analyses }
    },

    async breakdown(filter, by) {
      if (!existsSync(path)) return []
      const before = previousPeriod(filter)
      const current = await breakdownOf(filter, by)
      const earlier = before && (await breakdownOf(before, by))
      const figures = new Map(earlier?.map(({ dimension, ...rest }) => [dimension, rest]))
      const seenQuery = firstSeenQuery(by)
      const seenRows = seenQuery ? await rows<SeenRecord>(seenQuery, {}) : []
      const seen = new Map(seenRows.map(({ dimension, ...rest }) => [dimension, rest]))
      return current.map(({ dimension, ...row }) => ({
        key: dimension,
        ...row,
        firstSeen: seen.get(dimension)?.firstSeen ?? null,
        lastSeen: seen.get(dimension)?.lastSeen ?? null,
        // The step names a prompt version, which is only a hash; no other dimension needs it.
        step: (by === 'promptVersion' && seen.get(dimension)?.step) || null,
        previous: before ? (figures.get(dimension) ?? NO_FIGURES) : null
      }))
    },

    async series(filter) {
      if (!existsSync(path)) return []
      return rows<SeriesRow>(SERIES, filterValues(filter))
    },

    async author(filter) {
      if (!existsSync(path)) return NO_AUTHOR_FIGURES
      const headlineOf = async (period: ObservabilityFilter) => {
        const values = filterValues(period)
        const categories = await rows<AuthorCategory>(AUTHOR_CATEGORIES, values)
        const analyses = await rows<AuthorAnalysis>(AUTHOR_ANALYSES, values)
        return { categories, analyses, headline: authorHeadline(categories, analyses) }
      }
      const { categories, analyses, headline } = await headlineOf(filter)
      const before = previousPeriod(filter)
      return {
        weeks: await rows<AuthorWeek>(AUTHOR_WEEKS, filterValues(filter)),
        analyses,
        categories,
        headline,
        previous: before ? (await headlineOf(before)).headline : null
      }
    },

    async analyses(filter, query: AnalysisQuery, paging) {
      if (!existsSync(path)) return { items: [], total: 0 }
      const values = { ...filterValues(filter), search: query.search ?? null }
      return page<RecordedAnalysis>(ANALYSES, ANALYSES_ORDER, values, paging)
    },

    async requests(filter, query: RequestQuery, paging) {
      if (!existsSync(path)) return { items: [], total: 0, ...NO_REQUEST_SUMS }
      const values = {
        ...filterValues(filter),
        minDurationMs: query.minDurationMs ?? null,
        minRejected: query.minRejected ?? null,
        search: query.search ?? null
      }
      const result = await page<RecordedRequest>(
        REQUESTS,
        REQUESTS_ORDER[query.sort ?? 'started'],
        values,
        paging
      )
      const [sums] = await rows<RequestSums>(
        REQUESTS_SUMS.replace('QUERY', () => REQUESTS),
        values
      )
      return { ...NO_REQUEST_SUMS, ...sums, ...result }
    },

    async suggestions(filter, query: SuggestionQuery, paging) {
      if (!existsSync(path)) return { items: [], total: 0, requests: 0, analyses: 0 }
      const values = {
        ...filterValues(filter),
        decision: query.decision ?? null,
        search: query.search ?? null
      }
      const result = await page<
        Omit<RecordedSuggestion, 'body'> & { body: string; proposalText: string | null }
      >(`SELECT * EXCLUDE (spanId) FROM (${SUGGESTIONS})`, SUGGESTIONS_ORDER, values, paging)
      const [sources] = await rows<{ requests: number; analyses: number }>(
        SUGGESTIONS_SOURCES.replace('QUERY', () => SUGGESTIONS),
        values
      )
      return {
        total: result.total,
        requests: sources?.requests ?? 0,
        analyses: sources?.analyses ?? 0,
        items: result.items.map(stripProposal)
      }
    },

    async analysis(analysisId): Promise<RecordedAnalysisDetail | undefined> {
      if (!existsSync(path)) return undefined
      const values = { ...filterValues({}), analysisId }
      const spans = await rows<RecordedSpan>(stepsQuery(ANALYSIS_SPANS, await pictures()), values)
      const suggestions = await rows<
        Omit<RecordedAnalysisSuggestion, 'body'> & { body: string; proposalText: string | null }
      >(ANALYSIS_SUGGESTIONS, values)
      if (spans.length === 0 && suggestions.length === 0) return undefined
      return {
        analysisId,
        documentKey: spans.find((span) => span.documentKey !== null)?.documentKey ?? null,
        spans,
        suggestions: suggestions.map(stripProposal)
      }
    },

    async span(spanId): Promise<RecordedSpan | undefined> {
      if (!existsSync(path)) return undefined
      const [span] = await rows<RecordedSpan>(stepsQuery(SPAN_BY_ID, await pictures()), { spanId })
      return span
    }
  }
}
