import type { SpellEngine } from '../dictionary/index.js'
import type { Finding, Layer } from '../finding/index.js'
import type { LexicalOptions } from '../lexical/index.js'
import type { StyleOptions } from '../style/index.js'

/** Options of `createLinter`: those of every layer, the shared dictionary and the layers to run. */
export interface LinterOptions extends LexicalOptions, StyleOptions {
  /**
   * A loaded dictionary to share between linters. Loading costs about 0.7 s and 75 MB, so a
   * long-lived process (the hub's backend) loads it once with `loadSpanishDictionary()` and passes it
   * to every linter it creates. Loaded on demand when absent.
   */
  engine?: SpellEngine
  /** Which layers run. Default: all three. */
  layers?: readonly Layer[]
}

/** A linter built once by `createLinter` and run on any number of texts. */
export interface Linter {
  /**
   * Every finding in `text`, sorted by position, with no two findings sharing a character: when two
   * overlap, the lexical one wins over the context one, and the context one over the style one.
   */
  lint(text: string): Finding[]
}
