import type { Finding } from '../finding/index.js'
import type { StyleOptions } from '../style/index.js'

/** Options of `createLinter`: those of the style layer, the only one left. */
export type LinterOptions = StyleOptions

/** A linter built once by `createLinter` and run on any number of texts. */
export interface Linter {
  /** Every finding in `text`, sorted by position, with no two findings sharing a character. */
  lint(text: string): Finding[]
}
