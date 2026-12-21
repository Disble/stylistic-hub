import type { HubCall, HubResponse } from '../hub-api.types'

/** What the hub's API areas share over one connection: sending a call and reading its answer. */
export interface HubClient {
  /** Calls the API, turning a network failure into a sentence for the user. */
  send(call: HubCall, onData?: (text: string) => void): Promise<HubResponse>
  /** The JSON of an answer, or undefined when the body is not JSON. */
  parse(response: HubResponse): unknown
  /** The body of a successful answer; anything else rejects with the problem's `detail`. */
  succeed<T>(response: HubResponse): T
  /** Calls the API and returns its answer, which must be what `schema` says; anything else rejects with a sentence. */
  read<T>(
    call: HubCall,
    schema: { safeParse(data: unknown): { success: true; data: T } | { success: false } }
  ): Promise<T>
}
