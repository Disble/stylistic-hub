import { createLinter } from 'stylistic-lint'
import type { StaticChecker } from '../../ports/static-checker'

/**
 * The echoes, cacophonies and worn-out phrases of the workspace package `stylistic-lint`, as a static checker. The
 * linter is built once, and every finding is a style finding: its `replacement`, when it has one,
 * is the only candidate.
 */
export function createEchoChecker(): StaticChecker {
  const linter = createLinter()
  return {
    check: async (text) =>
      linter.lint(text).map((finding) => ({
        rule: finding.rule,
        source: 'stylistic-lint',
        category: 'estilo',
        start: finding.start,
        end: finding.end,
        text: finding.text,
        replacements: [finding.replacement].filter((replacement) => replacement !== undefined),
        message: finding.message
      }))
  }
}
