/** How to reach Keenable, and the transport that tests replace so no request leaves the computer. */
export interface KeenableSourceOptions {
  /** Replaces the HTTP fetch for tests; the endpoint stays fixed. */
  fetch?: typeof globalThis.fetch
}
