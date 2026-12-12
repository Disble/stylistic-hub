/**
 * The error a finished child failed with. OpenWorkflow fails a child step terminally and throws a
 * `StepError` (not exported) carrying the child's own error; anything else it throws from
 * `runWorkflow` pauses or fences the run and must reach OpenWorkflow untouched.
 */
export function childFailure(error: unknown): string | undefined {
  if (!(error instanceof Error) || error.name !== 'StepError') return undefined
  const original = (error as Error & { originalError?: unknown }).originalError
  return original instanceof Error ? original.message : error.message
}
