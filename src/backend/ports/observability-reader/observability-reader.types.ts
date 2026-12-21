import type { Span } from '../recorder'

/** The case a suggestion declares, as the recorder keeps it. */
type SuggestionCase = 'error' | 'mejora' | 'variante'

/** What the author did with a suggestion; `null` where an answer says there is no decision yet. */
type DecisionAction = 'accept' | 'reject'

/** The one dimension a breakdown groups by. */
export type BreakdownDimension =
  'step' | 'model' | 'document' | 'promptVersion' | 'case' | 'category' | 'severity'

/**
 * The filters every operation takes. Each one left out is no bound. A period is half-open: a request or a
 * suggestion counts when its time is at or after `from` and before `to`. Instants are ISO 8601.
 */
export interface ObservabilityFilter {
  from?: string | undefined
  to?: string | undefined
  step?: string | undefined
  model?: string | undefined
  documentKey?: string | undefined
  promptVersion?: string | undefined
  case?: SuggestionCase | undefined
  /** The suggestion's category as the model gave it (`gramatica`, `estilo`...). */
  category?: string | undefined
  /** The suggestion's severity as the model gave it (`high`, `medium`, `low`). */
  severity?: string | undefined
  /** `latest`: only what the newest analysis of each document produced (the one whose first step started last). */
  analysis?: 'latest' | undefined
}

/** Which slice of a list to read: at most `limit` rows after `offset` rows. */
export interface ObservabilityPaging {
  limit: number
  offset: number
}

/** A page of a list, with how many rows the filters match in all. */
export interface ObservabilityPage<T> {
  items: T[]
  total: number
}

/** What the model requests of a period used, and the suggestions they produced. */
export interface ObservabilityTotals {
  requests: number
  inputTokens: number
  outputTokens: number
  cacheReadTokens: number
  cacheWriteTokens: number
  reasoningTokens: number
  cost: number
  suggestions: number
  accepted: number
  rejected: number
  /** How many analyses the filters leave (as the analyses list counts them). */
  analyses: number
}

/** The figures a breakdown row holds for the period and, again, for the period before it. */
export interface BreakdownFigures {
  requests: number
  /** Input plus output plus cache-read plus cache-write tokens. */
  tokens: number
  cost: number
  suggestions: number
  accepted: number
  rejected: number
}

/** One value of the dimension a breakdown groups by, with its figures. */
export interface BreakdownRow extends BreakdownFigures {
  /** The value; null for requests or suggestions that have none (a suggestion kept from before the record). */
  key: string | null
  /** When the first request with this value started, over the whole record; null for a case, or a value no request has. */
  firstSeen: string | null
  /** When the last request with this value started, over the whole record; null for a case, or a value no request has. */
  lastSeen: string | null
  /** For a prompt version, the step most of its requests ran in; null for any other dimension. */
  step: string | null
  /** The period of equal length just before `from`; null when `from` or `to` is left out. */
  previous: BreakdownFigures | null
}

/** The tokens and cost of one day (in the computer's time zone) with a model request. */
export type SeriesRow = {
  /** `YYYY-MM-DD`. */
  day: string
} & Record<
  'inputTokens' | 'cacheReadTokens' | 'outputTokens' | 'cost' | 'inputCost' | 'cacheReadCost' | 'outputCost',
  number
>

/** One analysis as the record knows it, before the hub database adds its status and document title. */
export interface RecordedAnalysis extends Pick<BreakdownFigures, 'accepted' | 'rejected'> {
  analysisId: string
  /** When its first step started; null for one that has suggestions and no spans. */
  startedAt: string | null
  documentKey: string | null
  /** The parts that ran a step. */
  parts: number
  requests: number
  tokens: number
  cost: number
  /** With `accepted` and `rejected`: its suggestions, by the latest decision on each. */
  suggestions: number
  durationMs: number
}

/** The counts of a group of suggestions by what the author decided on them (the latest decision of each). */
interface DecisionCounts {
  accepted: number
  rejected: number
  /** No decision yet. */
  notReviewed: number
}

/** The suggestions made in one week of the computer's calendar. */
export interface AuthorWeek extends DecisionCounts {
  /** The Monday that starts the week, `YYYY-MM-DD`. */
  week: string
}

/** One analysis that has a recorded static-check step, with the words of its text. */
export interface AuthorAnalysis {
  analysisId: string
  /** When its first static-check step started. */
  startedAt: string
  /** Runs of non-space characters in the text of its parts. */
  words: number
  suggestions: number
}

/** The suggestions of one category. */
export interface AuthorCategory extends DecisionCounts {
  category: string
  suggestions: number
}

/** The two figures a period is summed up by; null where it has nothing to divide by. */
export interface AuthorHeadline {
  /** Accepted over accepted plus rejected. */
  acceptedShare: number | null
  /** Suggestions of the analyses listed, per 1,000 words of their text. */
  suggestionsPerThousandWords: number | null
}

/** What the author charts show for a period, and the headline of the period before. */
export interface AuthorFigures {
  /** Oldest first. */
  weeks: AuthorWeek[]
  /** Oldest first. */
  analyses: AuthorAnalysis[]
  /** The most suggestions first. */
  categories: AuthorCategory[]
  headline: AuthorHeadline
  /** The period of equal length just before `from`; null when `from` or `to` is left out. */
  previous: AuthorHeadline | null
}

/** The extra filter of the analyses list. */
export interface AnalysisQuery {
  /** Text found, ignoring case, in what any step of the analysis received or answered. */
  search?: string | undefined
}

/** The extra filters of the model requests list. */
export interface RequestQuery {
  minDurationMs?: number | undefined
  minRejected?: number | undefined
  /** Text found, ignoring case, in what the model received or answered. */
  search?: string | undefined
  /** Newest first by default; `duration` puts the slowest first. */
  sort?: 'started' | 'duration' | undefined
}

/** One request to the model as the record knows it. */
export interface RecordedRequest {
  id: string
  analysisId: string | null
  startedAt: string
  documentKey: string | null
  step: string | null
  /** The part of the chunk it worked on; null for a request that has none. */
  part: number | null
  model: string | null
  promptVersion: string | null
  /** The first 200 characters of what the model received. */
  preview: string | null
  durationMs: number
  tokens: number
  cost: number
  suggestions: number
  rejected: number
}

/** The sums over all the model requests that match (not only a page of them). */
export interface RequestSums {
  /** Their cost. */
  cost: number
  /** Their tokens: input plus output plus cache read and write. */
  tokens: number
  /** The suggestions they wrote. */
  suggestions: number
  /** Those the author rejected. */
  rejected: number
}

/** A page of model requests, and the sums over all the matching ones. */
type RequestPage = ObservabilityPage<RecordedRequest> & RequestSums

/** A page of suggestions, and where all the matching ones (not only the page) come from. */
export interface SuggestionPage extends ObservabilityPage<RecordedSuggestion> {
  /** How many distinct model requests they come from. */
  requests: number
  /** How many distinct analyses they come from. */
  analyses: number
}

/** The extra filters of the suggestions list. */
export interface SuggestionQuery {
  /** `none`: no decision yet. */
  decision?: DecisionAction | 'none' | undefined
  /** Text found, ignoring case, in the suggestion as stored. */
  search?: string | undefined
}

/** One suggestion as the record knows it. */
export interface RecordedSuggestion {
  id: string
  analysisId: string
  /** When the request that produced it ended; null for one kept from before the record. */
  suggestedAt: string | null
  case: SuggestionCase | null
  origin: 'model' | 'static' | null
  category: string
  severity: string
  /** The step of the request that wrote it; null for one kept from before the record. */
  step: string | null
  part: number
  /** The suggestion as stored. */
  body: Record<string, unknown>
  /** The author's latest decision. */
  decision: DecisionAction | null
  documentKey: string | null
}

/** One step of an analysis, with every column the record keeps: the recorder's `Span`, each field present. */
export type RecordedSpan = Required<Span>

/** A suggestion of one analysis, with the step that produced it and the author's decision. */
export interface RecordedAnalysisSuggestion {
  id: string
  /** The step that produced it; null for one kept from before the record. */
  spanId: string | null
  chunkId: string
  part: number
  position: number
  category: string
  severity: string
  case: SuggestionCase | null
  origin: 'model' | 'static' | null
  body: Record<string, unknown>
  decision: DecisionAction | null
}

/** The detail of one analysis as the record knows it. */
export interface RecordedAnalysisDetail {
  analysisId: string
  documentKey: string | null
  /** In time order. */
  spans: RecordedSpan[]
  suggestions: RecordedAnalysisSuggestion[]
}

/**
 * Where the backend reads what it recorded (docs/architecture.md, "Observability file"). A file that does
 * not exist yet answers empty results; a read that fails any other way rejects.
 */
export interface ObservabilityReader {
  /** What the model requests that match the filters used, and the suggestions they produced. */
  totals(filter: ObservabilityFilter): Promise<ObservabilityTotals>
  /** The same figures per value of one dimension, and for the period before. */
  breakdown(filter: ObservabilityFilter, by: BreakdownDimension): Promise<BreakdownRow[]>
  /** Tokens and cost per day, oldest first. */
  series(filter: ObservabilityFilter): Promise<SeriesRow[]>
  /** What the author charts show: suggestions per week, per analysis and per category, over the filter's period and document. */
  author(filter: ObservabilityFilter): Promise<AuthorFigures>
  /** Analyses, newest first; those with no spans last. */
  analyses(
    filter: ObservabilityFilter,
    query: AnalysisQuery,
    paging: ObservabilityPaging
  ): Promise<ObservabilityPage<RecordedAnalysis>>
  /** Model requests, newest first unless `sort` says otherwise. */
  requests(
    filter: ObservabilityFilter,
    query: RequestQuery,
    paging: ObservabilityPaging
  ): Promise<RequestPage>
  /** Suggestions, newest first. */
  suggestions(
    filter: ObservabilityFilter,
    query: SuggestionQuery,
    paging: ObservabilityPaging
  ): Promise<SuggestionPage>
  /** One analysis with its steps and suggestions; nothing when the record has neither. */
  analysis(analysisId: string): Promise<RecordedAnalysisDetail | undefined>
  /** One step by its own id, from any analysis or from none (a feedback or profile conversation carries no analysis); nothing when there is no such step. */
  span(spanId: string): Promise<RecordedSpan | undefined>
}
