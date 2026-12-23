import type { ObservabilityDetailSuggestion, ObservabilitySpan } from '../../../shared/bridge'

/** The tab the analysis detail is on: the shared steps inspector first, or the recorded text. */
export type DetailTab = 'steps' | 'text'

/** What the analysis view needs from its screen. */
export interface AnalysisViewProps {
  /** The analysis to show. */
  analysisId: string
  /** When the analysis started, as the Explore row the author came from wrote it: the title and last crumb. */
  label: string
  /** The author followed the Metrics link of the breadcrumb. */
  onOpenMetrics: () => void
  /** The author followed the Explore link of the breadcrumb. */
  onOpenExplore: () => void
}

/** One step of an analysis as the timeline and the panel draw it: the requests of one step, chunk and part, joined. */
export interface Step {
  /** The first request's id, which names the step. */
  key: string
  /** Every request of the step in time order. */
  spans: ObservabilitySpan[]
  /** The last request: the one whose answer the analysis went on with. */
  span: ObservabilitySpan
  /** The step's name. */
  title: string
  /** Milliseconds from the start of the analysis to the start of the step's first request. */
  offsetMs: number
  /** From the start of the first request to the end of the last. */
  durationMs: number
  /** The tokens of a model call (input, output, cache read and cache write) over its requests; null for a step on this computer. */
  tokens: number | null
  /** The cost of a model call over its requests; null when no request recorded one. */
  cost: number | null
  /** The suggestions this step produced, as the record ties them to one of its requests. */
  suggestions: ObservabilityDetailSuggestion[]
}

/** One row of the timeline: the analysis, one of its parts, or a step. */
export interface TimelineRow {
  kind: 'analysis' | 'part' | 'step'
  key: string
  name: string
  /** How far the row is indented: the analysis 0, a part 1, a step 2 (1 when it has no part). */
  depth: number
  offsetMs: number
  durationMs: number
  tokens: number | null
  cost: number | null
  /** Whether a step is a model call, which its bar's color says. */
  model: boolean
}
