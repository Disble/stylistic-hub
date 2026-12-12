/** Where the log lives; `maxBytes` is lowered only by tests. */
export interface ApplyFailureLogOptions {
  /** `addin-apply-failures.log` in the logs folder; a full one becomes `addin-apply-failures.1.log`. */
  logFile: string
  maxBytes?: number
}
