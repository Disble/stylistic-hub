import { createStyleLayer } from '../style/index.js'
import { tokenize } from '../tokenize/index.js'
import { withoutOverlaps } from './linter.helpers.js'
import type { Linter, LinterOptions } from './linter.types.js'

/**
 * Creates a linter that runs the style layer. Deterministic: the same text and options give the
 * same findings in the same order, which the hub relies on when a workflow step is replayed.
 */
export function createLinter(options: LinterOptions = {}): Linter {
  const style = createStyleLayer(options)

  return {
    lint(text) {
      return withoutOverlaps(text.length, style(text, tokenize(text)))
    }
  }
}
