import type { Finding } from '../finding/index.js'
import type { Token } from '../tokenize/index.js'
import { CONTEXT_RULES } from './context.constants.js'
import { overlapsRecent, toFinding } from './context.helpers.js'
import type { ContextRule } from './context.types.js'

/**
 * The context layer: words that exist but are wrong where they stand. Runs every rule on every
 * token; when two hits overlap, the earlier rule in `rules` wins.
 */
export function createContextLayer(rules: readonly ContextRule[] = CONTEXT_RULES) {
  return function context(text: string, tokens: readonly Token[]): Finding[] {
    const findings: Finding[] = []
    for (let i = 0; i < tokens.length; i += 1) {
      for (const rule of rules) {
        const hit = rule.check({ text, tokens, i })
        // Hits start at or after the current token, so only the last few findings can overlap.
        if (hit && !overlapsRecent(findings, hit)) findings.push(toFinding(text, rule, hit))
      }
    }
    return findings
  }
}
