import type { z } from 'zod'
import type { checkResponseSchema } from './languagetool.schema'

/** One match LanguageTool reports. */
export type LanguageToolMatch = z.infer<typeof checkResponseSchema>['matches'][number]

/** How the analysis reaches LanguageTool: its address, and a request that the main process start it. */
interface LanguageToolEndpoint {
  url: string | undefined
  request: () => void
}

/** What the checker needs; the clock and the wait are replaceable so tests need no real time. */
export interface LanguageToolCheckerOptions {
  access: LanguageToolEndpoint
  fetch: typeof fetch
  /** Receives one line each time a check goes without LanguageTool. */
  log: (line: string) => void
  /** Milliseconds on a monotonic clock; `Date.now` by default. */
  now?: () => number
  /** Resolves after the given milliseconds; a timer by default. */
  wait?: (ms: number) => Promise<void>
}
