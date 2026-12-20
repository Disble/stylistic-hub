import type { ExperimentComparison } from '../../../shared/bridge'

/** `text` when `value` is text, and nothing when it is anything else. */
function textOf(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined
}

/**
 * The words a suggestion a test added changes: the text it replaces and its replacement. The record keeps the whole
 * suggestion as JSON, so a field that is not text leaves the suggestion out rather than draw a guess.
 */
export function addedLine(added: ExperimentComparison['added'][number]): [string, string] | undefined {
  const anchor = textOf(added.anchor)
  const replacement = textOf(added.suggestedText)
  return anchor === undefined || replacement === undefined ? undefined : [anchor, replacement]
}
