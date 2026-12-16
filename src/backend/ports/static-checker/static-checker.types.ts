import type { WorkflowSuggestion } from '../../analysis/schemas'

/** The hub's correction category, the one suggestions carry. */
export type StaticFindingCategory = WorkflowSuggestion['category']

/**
 * One problem a static check found. `start` and `end` are UTF-16 offsets into the exact text given to
 * `check` (the indices of `String.prototype.slice`), so `text.slice(start, end) === finding.text`.
 */
export interface StaticFinding {
  /** The checker's own rule id, for example `QUEISMO` or `STYLE_ECHO`. */
  rule: string
  /** Which checker produced it. */
  source: 'languagetool' | 'stylistic-lint'
  category: StaticFindingCategory
  start: number
  end: number
  /** The flagged text. */
  text: string
  /** Candidate replacements for `text`, best first; empty when the checker has none. */
  replacements: string[]
  /** One sentence for the writer or the model. */
  message: string
}

/** A deterministic check of one text. */
export interface StaticChecker {
  /** The findings in `text`. It never rejects: a checker that cannot run answers no findings. */
  check(text: string): Promise<StaticFinding[]>
}
