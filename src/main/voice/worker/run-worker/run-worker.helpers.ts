/** The text of an error for the main process, which only needs to log or show it. */
export function describeError(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}
