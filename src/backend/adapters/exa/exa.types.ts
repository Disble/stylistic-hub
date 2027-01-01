import type { McpFetch } from '@earendil-works/pi-mcp'

/** One complete Exa result header, with its title lines joined and its body start index. */
export interface ExaResultHeader {
  title: string
  url: string
  bodyStart: number
}

/** How to reach Exa, and the transport that tests replace so no request leaves the computer. */
export interface ExaSourceOptions {
  /** The author's own Exa key, read per search and sent as `x-api-key`; absent uses the shared keyless endpoint. */
  apiKey?: () => string | undefined
  /** Replaces the HTTP fetch for tests; the endpoint stays fixed. */
  fetch?: McpFetch
}
