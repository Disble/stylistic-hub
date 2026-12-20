import type { ObservabilityDetailSuggestion, ObservabilitySpan } from '../../../shared/bridge'

/** A suggestion of a part as the datasets screens read it from the record. */
export interface PartSuggestion {
  id: string
  /** The request that produced it, as the record ties it; null when it does not. */
  spanId: string | null
  origin: ObservabilityDetailSuggestion['origin']
  decision: ObservabilityDetailSuggestion['decision']
  /** The text it changes, or the words a comment is about. */
  anchor: string
  /** The text that replaces the anchor; undefined for a comment. */
  replacement: string | undefined
  /** Why the model gave it. */
  reason: string | undefined
  /** The sentence around the anchor, as the model quoted it. */
  context: string
  /** Where the anchor is in the text of the part; null when the recorded text does not hold it. */
  at: { start: number; end: number } | null
}

/** One part of an analysis: its text as recorded, its steps and its suggestions in the order the model wrote them. */
export interface RecordedPart {
  key: string
  /** `Part 2`: parts count from 1 for the author. */
  label: string
  chunkId: string
  /** The part's number in its chunk, as the record names it. */
  part: number
  /** The text the part's steps received; empty when the record has none. */
  text: string
  spans: ObservabilitySpan[]
  suggestions: PartSuggestion[]
}

/** A stretch of a paragraph: plain text, or the place of a suggestion. */
export type Segment = { kind: 'text'; text: string } | { kind: 'suggestion'; suggestion: PartSuggestion }

/** One paragraph of the part's text, in pieces. */
export type Paragraph = Segment[]
