import type { Category, Severity } from '../finding/index.js'
import type { Token } from '../tokenize/index.js'

/** What a rule found: a span of the input and how to fix it. */
export interface RuleHit {
  start: number
  end: number
  /** Present only when the fix is certain (it becomes a track change in the hub). */
  replacement?: string
  /** Candidates for the writer when there is no certain replacement. */
  suggestions?: string[]
  message: string
}

/** Everything a rule may look at for the token it is called on. */
export interface RuleInput {
  text: string
  tokens: readonly Token[]
  /** Index of the current token. */
  i: number
}

/**
 * A context rule. `check` runs once per token and returns a hit or `null`. A rule must be
 * deterministic, must not read anything but its input, and must have positive and negative cases in
 * `context.test.ts` plus examples in the gold corpus before it may offer a `replacement`.
 */
export interface ContextRule {
  id: string
  category: Category
  severity: Severity
  /** Where the norm comes from, e.g. `dpd:haber`. Each one must be checked against the DPD. */
  ref?: string
  check(input: RuleInput): RuleHit | null
}
