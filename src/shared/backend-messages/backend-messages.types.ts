/** A suggestion the task pane could not apply in Word, as one JSON-ready log line (docs/api.md#diagnostics). */
export interface ApplyFailureMessage {
  type: 'apply-failure'
  line: Record<string, unknown>
}

/** An analysis wants the LanguageTool server; the main process starts it when it is not running. */
export interface LanguageToolWantedMessage {
  type: 'languagetool-wanted'
}

/** The hub's local plain-HTTP access could not listen on one loopback address; the HTTPS access is unaffected. */
export interface LocalAccessUnavailableMessage {
  type: 'local-access-unavailable'
  /** The loopback address that failed: `127.0.0.1` or `::1`. */
  address: string
  port: number
  /** Node's error code, such as `EADDRINUSE`, when it gave one. */
  code: string | undefined
  message: string
}
