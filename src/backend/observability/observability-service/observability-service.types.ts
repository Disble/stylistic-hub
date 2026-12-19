import type { AnalysisStatus } from '../../analysis/analysis'
import type { AnalysisRepository } from '../../ports/analysis-repository'
import type { DocumentRepository } from '../../ports/document-repository'
import type {
  AnalysisQuery,
  BreakdownDimension,
  BreakdownRow,
  ObservabilityPage,
  ObservabilityPaging,
  ObservabilityFilter,
  ObservabilityReader,
  RecordedAnalysis,
  RecordedAnalysisDetail,
  RecordedRequest,
  RecordedSuggestion,
  RequestQuery,
  RequestSums,
  SuggestionPage,
  SuggestionQuery
} from '../../ports/observability-reader'

/** What the observability service reads from. */
export interface ObservabilityServiceDeps {
  /** What the backend recorded. */
  reader: ObservabilityReader
  /** Where an analysis' status lives. */
  analyses: Pick<AnalysisRepository, 'get'>
  /** Where a document's title lives. */
  documents: Pick<DocumentRepository, 'get'>
}

/** The title of a document as the hub shows it; null when the hub no longer has it or it has none. */
interface Titled {
  documentTitle: string | null
}

/** An analysis of the record with what the hub database adds: its status, and its document's title. */
type AnalysisSummary = RecordedAnalysis & Titled & { status: AnalysisStatus | null }

/** A model request of the record with its document's title. */
type RequestSummary = RecordedRequest & Titled

/** A suggestion of the record with its document's title. */
type SuggestionSummary = RecordedSuggestion & Titled

/** One analysis of the record with its status and document title. */
type AnalysisDetail = RecordedAnalysisDetail & Titled & { status: AnalysisStatus | null }

/**
 * What the record says about the backend's work, joined with what only the hub database knows. The figures
 * come from the record alone; the hub database adds an analysis' status and a document's title.
 */
export interface ObservabilityService extends Pick<ObservabilityReader, 'totals' | 'series' | 'author'> {
  /** The breakdown, each row with its document's title when grouped by document, else null. */
  breakdown(
    filter: ObservabilityFilter,
    by: BreakdownDimension
  ): Promise<(BreakdownRow & { title: string | null })[]>
  analyses(
    filter: ObservabilityFilter,
    query: AnalysisQuery,
    paging: ObservabilityPaging
  ): Promise<ObservabilityPage<AnalysisSummary>>
  requests(
    filter: ObservabilityFilter,
    query: RequestQuery,
    paging: ObservabilityPaging
  ): Promise<ObservabilityPage<RequestSummary> & RequestSums>
  suggestions(
    filter: ObservabilityFilter,
    query: SuggestionQuery,
    paging: ObservabilityPaging
  ): Promise<ObservabilityPage<SuggestionSummary> & Pick<SuggestionPage, 'requests' | 'analyses'>>
  /** One analysis; nothing when neither the record nor the hub database knows it. */
  analysis(analysisId: string): Promise<AnalysisDetail | undefined>
}
