/**
 * The hub's correction categories (stylistic-hub `src/backend/analysis/schemas`). A finding uses the
 * same values so the hub maps it to a suggestion without a translation table.
 */
export type Category = 'ortografia' | 'gramatica' | 'puntuacion' | 'tipografia' | 'lexico' | 'estilo'

/** The hub's severities. */
export type Severity = 'high' | 'medium' | 'low'

/**
 * Which pass produced a finding. Only `style` (echoes and cacophonies) remains: spelling and grammar
 * come from LanguageTool. The type stays so the finding contract is stable.
 */
export type Layer = 'style'

/** A span of the input in UTF-16 code units: the indices of `String.prototype.slice`. */
export interface Span {
  start: number
  end: number
}

/**
 * One problem found in the text. `start`/`end` are UTF-16 offsets into the exact string given to
 * `lint`, so `text.slice(start, end) === finding.text` always holds.
 *
 * `replacement` is present only when the fix is certain enough to apply as a track change; without
 * it the hub shows the finding as a comment. `rule` ids are stable: the hub stores them, counts
 * vetoes per rule and may key the writer's word list on a rule.
 */
export interface Finding extends Span {
  rule: string
  layer: Layer
  category: Category
  severity: Severity
  /** The flagged text, equal to `input.slice(start, end)`. */
  text: string
  /** The certain fix for `text`; absent when the fix is not certain. */
  replacement?: string
  /** Candidates shown to the writer when there is no certain `replacement`. */
  suggestions?: string[]
  /** One sentence in Spanish for the writer. */
  message: string
  /** Where the norm comes from, e.g. `dpd:haber`. Verify each one before relying on it. */
  ref?: string
  /** Another span the finding refers to, e.g. the earlier word of a repetition. */
  related?: Span
}
