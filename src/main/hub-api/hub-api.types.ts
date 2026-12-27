/** Where and how the main process reaches the backend: the same setup the health checks use. */
export interface HubConnection {
  port: number
  token: string
  /** The hub CA, trusted unless `leafFile` pins the managed leaf (docs/health-check-tls.md). */
  caFile: string
  /** The managed leaf to pin; undefined keeps trusting the CA. */
  leafFile?: string | undefined
}

/** One HTTPS call to the backend. */
export interface HubCall {
  /** Path with its query, such as `/api/v1/documents`. */
  path: string
  /** Defaults to `GET`. */
  method?: string
  /** Sent as JSON when present. */
  body?: unknown
  /** Longer than this without a byte counts as a failed call. */
  timeoutMs: number
  /** Longer than this in all counts as a failed call, however much it still sends. */
  deadlineMs?: number
  /** Aborting it closes the connection and rejects the call, even halfway through a streamed answer. */
  signal?: AbortSignal
}

/** What the backend answered: the status and the raw body text. */
export interface HubResponse {
  status: number
  body: string
}
