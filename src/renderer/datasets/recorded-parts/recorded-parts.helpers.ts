import type { ObservabilityAnalysisDetail, ObservabilityDetailSuggestion } from '../../../shared/bridge'
import { readBody } from '../../metrics/explore-view/explore-lists'
import { ORDINALS, PART_STEPS } from './recorded-parts.constants'
import type { Paragraph, PartSuggestion, RecordedPart, Segment } from './recorded-parts.types'

/** A string of a recorded body, or undefined for anything else. */
function textOf(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined
}

/** The text a part's steps received: the static check's input is `{ text }`; what is not that shape gives nothing. */
function partText(input: string | null): string {
  try {
    return textOf((JSON.parse(input ?? 'null') as { text?: unknown } | null)?.text) ?? ''
  } catch {
    return ''
  }
}

/** Where the suggestion's anchor is in `text`: inside the context it quotes. Nothing when either is not found. */
function locate(text: string, context: string, anchor: string): PartSuggestion['at'] {
  const around = context ? text.indexOf(context) : -1
  const inside = around < 0 ? -1 : context.indexOf(anchor)
  if (!anchor || inside < 0) return null
  const start = around + inside
  return { start, end: start + anchor.length }
}

/** A suggestion of the record, read the way the screens show it, and placed in `text`. */
function readSuggestion(suggestion: ObservabilityDetailSuggestion, text: string): PartSuggestion {
  const { from, to, why } = readBody(suggestion.body)
  const context = textOf(suggestion.body.context) ?? ''
  return {
    id: suggestion.id,
    spanId: suggestion.spanId,
    origin: suggestion.origin,
    decision: suggestion.decision,
    anchor: from ?? '',
    replacement: to,
    reason: why,
    context,
    at: locate(text, context, from ?? '')
  }
}

/**
 * The parts of an analysis in the order they started, whichever chunk they are of, each with the text its steps
 * received and its suggestions placed in that text. A part the record knows only by its suggestions comes last.
 */
export function partsOf(detail: ObservabilityAnalysisDetail): RecordedPart[] {
  const keyOf = (chunkId: string, part: number | null) => `${chunkId}|${part}`
  const order = new Map<string, { chunkId: string; part: number }>()
  for (const entry of [...detail.spans, ...detail.suggestions]) {
    if (entry.part === null) continue
    order.set(keyOf(entry.chunkId ?? '', entry.part), { chunkId: entry.chunkId ?? '', part: entry.part })
  }
  return [...order.entries()].map(([key, { chunkId, part }], index) => {
    const spans = detail.spans.filter((span) => keyOf(span.chunkId ?? '', span.part) === key)
    const text = partText(spans.find((span) => span.step === 'static-check')?.input ?? null)
    return {
      key,
      label: `Part ${index + 1}`,
      chunkId,
      part,
      text,
      spans,
      suggestions: detail.suggestions
        .filter((suggestion) => keyOf(suggestion.chunkId, suggestion.part) === key)
        .sort((a, b) => a.position - b.position)
        .map((suggestion) => readSuggestion(suggestion, text))
    }
  })
}

/**
 * The paragraphs of the part's text, split where the text breaks its lines, with each placed suggestion where it
 * stands. A suggestion that overlaps one before it is left out, as it was never shown to the author.
 */
export function paragraphsOf(part: RecordedPart): Paragraph[] {
  const placed = part.suggestions
    .filter((suggestion) => suggestion.at)
    .sort((a, b) => a.at!.start - b.at!.start)
  const segments: Segment[] = []
  let cursor = 0
  for (const suggestion of placed) {
    if (suggestion.at!.start < cursor) continue
    segments.push(
      { kind: 'text', text: part.text.slice(cursor, suggestion.at!.start) },
      { kind: 'suggestion', suggestion }
    )
    cursor = suggestion.at!.end
  }
  segments.push({ kind: 'text', text: part.text.slice(cursor) })
  const paragraphs: Paragraph[] = [[]]
  for (const segment of segments) {
    if (segment.kind === 'suggestion') paragraphs.at(-1)!.push(segment)
    else
      segment.text.split('\n').forEach((line, index) => {
        if (index > 0) paragraphs.push([])
        if (line) paragraphs.at(-1)!.push({ kind: 'text', text: line })
      })
  }
  return paragraphs.filter((paragraph) => paragraph.length > 0)
}

/** Which paragraph of the part a suggestion is in, in words: `fourth paragraph`; nothing when it is not placed. */
export function paragraphName(part: RecordedPart, suggestion: PartSuggestion): string | undefined {
  const paragraph = paragraphsOf(part).findIndex((entry) =>
    entry.some((segment) => segment.kind === 'suggestion' && segment.suggestion.id === suggestion.id)
  )
  if (paragraph < 0) return undefined
  return ORDINALS[paragraph] ? `${ORDINALS[paragraph]} paragraph` : `paragraph ${paragraph + 1}`
}

/** The key of the step that made a suggestion: the quick checks for a static finding, else the step of its request. */
export function producedBy(part: RecordedPart, suggestion: PartSuggestion): string | undefined {
  if (suggestion.origin === 'static') return 'static-check'
  return part.spans.find((span) => span.id === suggestion.spanId)?.step ?? undefined
}

/** The name the author reads for a step of the record. */
export function stepLabel(key: string): string {
  return PART_STEPS.find((step) => step.key === key)?.label ?? key
}

/** How many suggestions of the part a step made, as the card says it: `18 of the 24; the other 6 came from Quick checks`. */
export function shareOf(part: RecordedPart, key: string): string {
  const others = new Map<string, number>()
  let own = 0
  for (const suggestion of part.suggestions) {
    const maker = producedBy(part, suggestion)
    if (maker === key) own += 1
    else others.set(maker ?? 'unknown', (others.get(maker ?? 'unknown') ?? 0) + 1)
  }
  if (others.size === 0) return String(own)
  const rest = part.suggestions.length - own
  const names = [...others.keys()].map((other) =>
    other === 'unknown' ? 'steps the record does not name' : stepLabel(other)
  )
  return `${own} of the ${part.suggestions.length}; the other ${rest} came from ${names.join(' and ')}`
}
