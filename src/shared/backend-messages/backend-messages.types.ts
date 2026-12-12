/** A suggestion the task pane could not apply in Word, as one JSON-ready log line (docs/api.md#diagnostics). */
export interface ApplyFailureMessage {
  type: 'apply-failure'
  line: Record<string, unknown>
}
