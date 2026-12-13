// Public API of stylistic-lint. Everything else is internal and may change without notice.
export { createLinter } from './linter/index.js'
export type { Linter, LinterOptions } from './linter/index.js'
export type { Category, Finding, Layer, Severity, Span } from './finding/index.js'
export { lineColumn } from './cli/index.js'
