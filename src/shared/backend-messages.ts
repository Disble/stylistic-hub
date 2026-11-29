// Messages the backend utilityProcess posts to the main process over `process.parentPort`. A hub or a
// server that does not know a message ignores it, so either side can be older than the other.

/** A suggestion the task pane could not locate in Word, as one JSON-ready log line (docs/api.md#diagnostics). */
export interface LocateFailureMessage {
  type: 'locate-failure'
  line: Record<string, unknown>
}

/** Whether a message from the backend is a locate failure. */
export function isLocateFailureMessage(message: unknown): message is LocateFailureMessage {
  const candidate = message as Partial<LocateFailureMessage> | null
  return (
    typeof candidate === 'object' &&
    candidate !== null &&
    candidate.type === 'locate-failure' &&
    typeof candidate.line === 'object' &&
    candidate.line !== null
  )
}
