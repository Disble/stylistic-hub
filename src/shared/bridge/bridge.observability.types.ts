/** The cases a suggestion declares. */
type ObservabilityCase = 'error' | 'mejora' | 'variante'

/** What the author did with a suggestion. */
type ObservabilityDecision = 'accept' | 'reject'

/** The dimension a breakdown groups by. */
type ObservabilityDimension =
  'step' | 'model' | 'document' | 'promptVersion' | 'case' | 'category' | 'severity'

/** The status of an analysis; null in an answer when the hub no longer has it. */
type ObservabilityStatus = 'running' | 'completed' | 'partial' | 'failed' | 'canceled'

/** The period and the filters every read of the record takes; each one left out is no bound. */
export interface ObservabilityFilter {
  /** Start of the period (ISO 8601 with its offset), included. */
  from?: string | undefined
  /** End of the period (ISO 8601 with its offset), not included. */
  to?: string | undefined
  step?: string | undefined
  model?: string | undefined
  documentKey?: string | undefined
  promptVersion?: string | undefined
  case?: ObservabilityCase | undefined
  /** The suggestion's category, such as `gramatica`. */
  category?: string | undefined
  /** The suggestion's severity: `high`, `medium` or `low`. */
  severity?: string | undefined
  /** `latest`: only what the newest analysis of each document produced. */
  analysis?: 'latest' | undefined
}

/** The page of a list: 1 to 200 items, 50 when left out. */
interface ObservabilityPaging {
  limit?: number | undefined
  offset?: number | undefined
}

/** What a breakdown asks: the filters and the dimension to group by. */
export interface ObservabilityBreakdownQuery extends ObservabilityFilter {
  by: ObservabilityDimension
}

/** What the analyses list asks. */
export interface ObservabilityAnalysesQuery extends ObservabilityFilter, ObservabilityPaging {
  /** Text in what any step of the analysis received or answered. */
  search?: string | undefined
}

/** What the model requests list asks. */
export interface ObservabilityRequestsQuery extends ObservabilityFilter, ObservabilityPaging {
  minDurationMs?: number | undefined
  minRejected?: number | undefined
  /** Text in what the model received or answered. */
  search?: string | undefined
  /** Both put the largest first; `started` when left out. */
  sort?: 'started' | 'duration' | undefined
}

/** What the suggestions list asks. */
export interface ObservabilitySuggestionsQuery extends ObservabilityFilter, ObservabilityPaging {
  /** `none` keeps the suggestions the author has not decided. */
  decision?: ObservabilityDecision | 'none' | undefined
  /** Text in the suggestion as stored. */
  search?: string | undefined
}

/** One page of a list and how many items match in all. */
export interface ObservabilityPage<T> {
  items: T[]
  total: number
}

/** A page of model requests, and the sums over all the matching ones (not only the page). */
export interface ObservabilityRequestPage extends ObservabilityPage<ObservabilityRequestItem> {
  cost: number
  /** Input plus output plus cache read and write. */
  tokens: number
  /** The suggestions they wrote. */
  suggestions: number
  /** Those the author rejected. */
  rejected: number
}

/** A page of suggestions, and where all the matching ones (not only the page) come from. */
export interface ObservabilitySuggestionPage extends ObservabilityPage<ObservabilitySuggestionItem> {
  /** How many model requests they come from. */
  requests: number
  /** How many analyses they come from. */
  analyses: number
}

/** What the model requests of a period used, and the suggestions they produced. */
export type ObservabilityTotals = Record<
  | 'requests'
  | 'inputTokens'
  | 'outputTokens'
  | 'cacheReadTokens'
  | 'cacheWriteTokens'
  | 'reasoningTokens'
  | 'cost'
  | 'suggestions'
  | 'accepted'
  | 'rejected'
  | 'analyses',
  number
>

/** What analyses, requests and breakdown rows all report of the work they cover. */
interface Spend {
  tokens: number
  cost: number
  suggestions: number
}

/** A document as the hub knows it; its title is null when the hub no longer has the document. */
interface Documented {
  documentKey: string | null
  documentTitle: string | null
}

/** The figures of one value of a breakdown, for one period. */
interface ObservabilityFigures extends Spend {
  requests: number
  accepted: number
  rejected: number
}

/** One value of the dimension a breakdown groups by. */
export interface ObservabilityBreakdownRow extends ObservabilityFigures {
  key: string | null
  /** The document's title when grouped by document; else null. */
  title: string | null
  /** When the first request with this value started, over the whole record; null for a case. */
  firstSeen: string | null
  /** When the last request with this value started, over the whole record; null for a case. */
  lastSeen: string | null
  /** For a prompt version, the step most of its requests ran in; else null. */
  step: string | null
  /** The same figures for the period of equal length just before `from`; null when `from` or `to` is left out. */
  previous: ObservabilityFigures | null
}

/** Tokens and cost of one day (in the computer's time zone) with a model request. */
export interface ObservabilitySeriesRow {
  day: string
  inputTokens: number
  cacheReadTokens: number
  outputTokens: number
  cost: number
  inputCost: number
  cacheReadCost: number
  outputCost: number
}

/** The counts of a group of suggestions by what the author decided on them. */
interface ObservabilityDecided {
  accepted: number
  rejected: number
  /** No decision yet. */
  notReviewed: number
}

/** The two figures a period is summed up by; null where there is nothing to divide by. */
export interface ObservabilityAuthorHeadline {
  /** Accepted over accepted plus rejected. */
  acceptedShare: number | null
  /** Suggestions of the listed analyses per 1,000 words of their text. */
  suggestionsPerThousandWords: number | null
}

/** What the author charts show: suggestions per week, per analysis and per category, and the headline. */
export interface ObservabilityAuthor {
  /** Oldest first; `week` is the Monday that starts it, `YYYY-MM-DD`, in the computer's calendar. */
  weeks: (ObservabilityDecided & { week: string })[]
  /** Analyses with a recorded static-check step, oldest first. */
  analyses: { analysisId: string; startedAt: string; words: number; suggestions: number }[]
  /** The most suggestions first. */
  categories: (ObservabilityDecided & { category: string; suggestions: number })[]
  headline: ObservabilityAuthorHeadline
  /** The period of equal length just before `from`; null when `from` or `to` is left out. */
  previous: ObservabilityAuthorHeadline | null
}

/** One analysis of the record. */
export interface ObservabilityAnalysisItem
  extends Spend, Documented, Pick<ObservabilityFigures, 'accepted' | 'rejected'> {
  analysisId: string
  /** Null for an analysis kept from before the record. */
  startedAt: string | null
  status: ObservabilityStatus | null
  parts: number
  requests: number
  durationMs: number
}

/** One request to the model. */
export interface ObservabilityRequestItem extends Spend, Documented {
  id: string
  analysisId: string | null
  startedAt: string
  step: string | null
  /** The part of the chunk it worked on. */
  part: number | null
  model: string | null
  promptVersion: string | null
  /** The first 200 characters of what the model received. */
  preview: string | null
  durationMs: number
  rejected: number
}

/** Who wrote a suggestion: the model, or a static finding the model passed on; null for one kept from before the record. */
type ObservabilityOrigin = 'model' | 'static' | null

/** One suggestion of the record. */
export interface ObservabilitySuggestionItem {
  id: string
  analysisId: string
  suggestedAt: string | null
  case: ObservabilityCase | null
  origin: ObservabilityOrigin
  category: string
  severity: string
  /** The step of the request that wrote it; null for a suggestion kept from before the record. */
  step: string | null
  part: number
  /** The suggestion as the hub stores it. */
  body: Record<string, unknown>
  /** The latest decision, if there is one. */
  decision: ObservabilityDecision | null
  documentKey: string | null
  documentTitle: string | null
}

/** What the record may lack of a step, as text. */
type SpanTexts = Record<
  | 'analysisId'
  | 'chunkId'
  | 'documentKey'
  | 'step'
  | 'firstTokenAt'
  | 'provider'
  | 'model'
  | 'promptVersion'
  | 'responseId'
  | 'stopReason'
  | 'error'
  | 'system'
  | 'input'
  | 'output',
  string | null
>

/** What the record may lack of a step, as numbers. */
type SpanNumbers = Record<
  | 'part'
  | 'inputTokens'
  | 'outputTokens'
  | 'cacheReadTokens'
  | 'cacheWriteTokens'
  | 'reasoningTokens'
  | 'cost'
  | 'inputCost'
  | 'outputCost'
  | 'cacheReadCost'
  | 'cacheWriteCost',
  number | null
>

/** One step of an analysis, with every column the record keeps. */
export interface ObservabilitySpan extends SpanTexts, SpanNumbers {
  id: string
  kind: 'model' | 'local'
  startedAt: string
  endedAt: string
  fastTier: boolean | null
}

/** A suggestion of one analysis, with the step that produced it. */
export interface ObservabilityDetailSuggestion {
  id: string
  /** The step that produced it, if the record has it. */
  spanId: string | null
  chunkId: string
  part: number
  position: number
  category: string
  severity: string
  case: ObservabilityCase | null
  origin: ObservabilityOrigin
  body: Record<string, unknown>
  decision: ObservabilityDecision | null
}

/** One analysis with its steps in time order and the suggestions it produced. */
export interface ObservabilityAnalysisDetail {
  analysisId: string
  status: ObservabilityStatus | null
  documentKey: string | null
  documentTitle: string | null
  spans: ObservabilitySpan[]
  suggestions: ObservabilityDetailSuggestion[]
}
