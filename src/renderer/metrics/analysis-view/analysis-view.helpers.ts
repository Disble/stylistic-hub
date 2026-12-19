import type {
  ObservabilityAnalysisDetail,
  ObservabilityDetailSuggestion,
  ObservabilitySpan
} from '../../../shared/bridge'
import { formatCost, formatDuration, formatStepTokens } from '../format'
import { rowName } from '../metrics-breakdown'
import { CORRECTION_STEP, ENDED, SAVE_STEP } from './analysis-view.constants'
import type { Step, TimelineRow } from './analysis-view.types'

/** An instant of the record in milliseconds. */
function ms(instant: string): number {
  return Date.parse(instant)
}

/** The time from the first step that started to the last one that ended; nothing for an analysis with no steps. */
export function totalMs(spans: ObservabilitySpan[]): number {
  if (spans.length === 0) return 0
  return (
    Math.max(...spans.map((span) => ms(span.endedAt))) - Math.min(...spans.map((span) => ms(span.startedAt)))
  )
}

/** The tokens a model call used: what it read, wrote, took from cache and returned; what the record lacks counts 0. */
function tokensOf(span: ObservabilitySpan): number {
  return (
    (span.inputTokens ?? 0) +
    (span.outputTokens ?? 0) +
    (span.cacheReadTokens ?? 0) +
    (span.cacheWriteTokens ?? 0)
  )
}

/** The sum of the figures a list of requests recorded, or null when none recorded one. */
function sum(values: (number | null)[]): number | null {
  const known = values.filter((value) => value !== null)
  return known.length === 0 ? null : known.reduce((total, value) => total + value, 0)
}

/**
 * The suggestions a step shows. The record ties each to the correction's last request, so the correction has those
 * its model wrote (the others are static findings it passed through) and the save, which stored them for the add-in,
 * has every one of its chunk and part. The instructions record none: their suggestions are in their answer.
 */
function suggestionsOf(
  detail: ObservabilityAnalysisDetail,
  span: ObservabilitySpan,
  ids: Set<string>
): ObservabilityDetailSuggestion[] {
  if (span.step === SAVE_STEP)
    return detail.suggestions.filter(
      (suggestion) => suggestion.chunkId === span.chunkId && suggestion.part === span.part
    )
  const tied = detail.suggestions.filter((suggestion) => suggestion.spanId && ids.has(suggestion.spanId))
  return span.step === CORRECTION_STEP ? tied.filter((suggestion) => suggestion.origin === 'model') : tied
}

/**
 * The steps of an analysis in time order, each placed from the analysis's start. The requests of one step, chunk and
 * part (a step the model was asked again, after a failure) are one step.
 */
export function stepsOf(detail: ObservabilityAnalysisDetail): Step[] {
  const origin = Math.min(...detail.spans.map((span) => ms(span.startedAt)))
  const groups = new Map<string, ObservabilitySpan[]>()
  for (const span of detail.spans) {
    const key = `${span.step}|${span.chunkId}|${span.part}`
    groups.set(key, [...(groups.get(key) ?? []), span])
  }
  return [...groups.values()].map((spans) => {
    const span = spans[spans.length - 1]!
    const ids = new Set(spans.map((entry) => entry.id))
    const model = span.kind === 'model'
    return {
      key: spans[0]!.id,
      spans,
      span,
      title: rowName('step', span.step),
      offsetMs: ms(spans[0]!.startedAt) - origin,
      durationMs: ms(span.endedAt) - ms(spans[0]!.startedAt),
      tokens: model ? sum(spans.map(tokensOf)) : null,
      cost: sum(spans.map((entry) => entry.cost)),
      suggestions: suggestionsOf(detail, span, ids)
    }
  })
}

/** What a group row (the analysis or a part) holds: the steps' span and, when they used a model, their sums. */
function groupOf(
  kind: 'analysis' | 'part',
  key: string,
  name: string,
  depth: number,
  steps: Step[]
): TimelineRow {
  const start = Math.min(...steps.map((step) => step.offsetMs))
  const end = Math.max(...steps.map((step) => step.offsetMs + step.durationMs))
  return {
    kind,
    key,
    name,
    depth,
    offsetMs: start,
    durationMs: end - start,
    tokens: sum(steps.map((step) => step.tokens)),
    cost: sum(steps.map((step) => step.cost)),
    model: false
  }
}

/**
 * The rows of the timeline as the mockup lays them out: the analysis, then each part as a group followed by its
 * steps, in the order the parts started, with the steps that belong to no part among them by when they ran.
 */
export function rowsOf(steps: Step[]): TimelineRow[] {
  if (steps.length === 0) return []
  const rows: TimelineRow[] = [groupOf('analysis', 'analysis', 'Analysis', 0, steps)]
  const opened = new Set<number>()
  for (const step of steps) {
    const { part } = step.span
    if (part !== null && !opened.has(part)) {
      opened.add(part)
      // Parts count from 0 in the record and from 1 for the author.
      rows.push(
        groupOf(
          'part',
          `part-${part}`,
          `Part ${part + 1}`,
          1,
          steps.filter((entry) => entry.span.part === part)
        )
      )
    }
    rows.push({
      kind: 'step',
      key: step.key,
      name: step.title,
      depth: part === null ? 1 : 2,
      offsetMs: step.offsetMs,
      durationMs: step.durationMs,
      tokens: step.tokens,
      cost: step.cost,
      model: step.span.kind === 'model'
    })
  }
  return rows
}

/** The line under the title: the document, how many parts, and how the analysis ended and after how long. */
export function headerLine(detail: ObservabilityAnalysisDetail): string {
  const parts = new Set(detail.spans.map((span) => span.part).filter((part) => part !== null)).size
  const time = formatDuration(totalMs(detail.spans))
  return [
    rowName('document', detail.documentKey, detail.documentTitle),
    `${parts} ${parts === 1 ? 'part' : 'parts'}`,
    detail.status ? `${ENDED[detail.status]} ${time}` : time
  ].join(' · ')
}

/** The four figures of the header: the model calls, their tokens and cost, and the suggestions of the analysis. */
export function tilesOf(detail: ObservabilityAnalysisDetail): [string, string][] {
  const calls = detail.spans.filter((span) => span.kind === 'model')
  // A call asked again after a failure is one call, as its row is.
  const asked = stepsOf(detail).filter((step) => step.span.kind === 'model')
  return [
    ['Model calls', String(asked.length)],
    ['Tokens', formatStepTokens(calls.reduce((sum, span) => sum + tokensOf(span), 0))],
    ['Cost', formatCost(calls.reduce((sum, span) => sum + (span.cost ?? 0), 0))],
    ['Suggestions', String(detail.suggestions.length)]
  ]
}
