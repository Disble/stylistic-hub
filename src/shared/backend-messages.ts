// Messages the backend utilityProcess posts to the main process over `process.parentPort`. A hub or a
// server that does not know a message ignores it, so either side can be older than the other.

/** A suggestion the task pane could not apply in Word, as one JSON-ready log line (docs/api.md#diagnostics). */
export interface ApplyFailureMessage {
  type: 'apply-failure'
  line: Record<string, unknown>
}

/** Whether a message from the backend is an apply failure. */
export function isApplyFailureMessage(message: unknown): message is ApplyFailureMessage {
  const candidate = message as Partial<ApplyFailureMessage> | null
  return (
    typeof candidate === 'object' &&
    candidate !== null &&
    candidate.type === 'apply-failure' &&
    typeof candidate.line === 'object' &&
    candidate.line !== null
  )
}
