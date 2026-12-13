import { createContextLayer } from '../context/index.js'
import { loadSpanishDictionary } from '../dictionary/index.js'
import { createLexicalLayer } from '../lexical/index.js'
import { createStyleLayer } from '../style/index.js'
import { tokenize } from '../tokenize/index.js'
import { ALL_LAYERS } from './linter.constants.js'
import { withoutOverlaps } from './linter.helpers.js'
import type { Linter, LinterOptions } from './linter.types.js'

/**
 * Creates a linter. Deterministic: the same text and options give the same findings in the same
 * order, which the hub relies on when a workflow step is replayed.
 */
export function createLinter(options: LinterOptions = {}): Linter {
  const engine = options.engine ?? loadSpanishDictionary()
  const layers = new Set(options.layers ?? ALL_LAYERS)
  const lexical = createLexicalLayer(engine, options)
  const context = createContextLayer()
  const style = createStyleLayer(engine, options)

  return {
    lint(text) {
      const tokens = tokenize(text)
      return withoutOverlaps(text.length, [
        ...(layers.has('lexical') ? lexical(tokens) : []),
        ...(layers.has('context') ? context(text, tokens) : []),
        ...(layers.has('style') ? style(text, tokens) : [])
      ])
    }
  }
}
