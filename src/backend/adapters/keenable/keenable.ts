import type { WebSearchResult, WebSearchSource } from '../../ports/research'
import {
  KEENABLE_OBJECTIVE,
  KEENABLE_RESULT_LIMIT,
  KEENABLE_SEARCH_URL,
  KEENABLE_SNIPPET_MAX_LENGTH,
  KEENABLE_TIMEOUT_MS,
  KEENABLE_TITLE
} from './keenable.constants'
import { hitsOf, malformedFailure, rateLimitFailure, transportFailure } from './keenable.helpers'
import type { KeenableSourceOptions } from './keenable.types'

/**
 * Searches the open web through Keenable's public keyless JSON endpoint. Only the general query is sent,
 * with the fixed title header and no credentials, and URLs found are never fetched. The request has its
 * own deadline combined with the caller's signal. Rate limits, transport failures and malformed replies
 * reject with distinct fixed messages; an empty result is a normal not_found.
 */
export function createKeenableSource({ fetch: injected }: KeenableSourceOptions = {}): WebSearchSource {
  const baseFetch = injected ?? globalThis.fetch

  return {
    async search(rawQuery, signal): Promise<WebSearchResult> {
      signal?.throwIfAborted()
      const deadline = AbortSignal.timeout(KEENABLE_TIMEOUT_MS)
      const requestSignal = signal ? AbortSignal.any([signal, deadline]) : deadline
      let response: Response
      try {
        response = await baseFetch(KEENABLE_SEARCH_URL, {
          method: 'POST',
          redirect: 'error',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
            'X-Keenable-Title': KEENABLE_TITLE
          },
          body: JSON.stringify({
            query: rawQuery.trim(),
            objective: KEENABLE_OBJECTIVE,
            max_results: KEENABLE_RESULT_LIMIT,
            snippet_max_length: KEENABLE_SNIPPET_MAX_LENGTH
          }),
          signal: requestSignal
        })
      } catch (error) {
        if (signal?.aborted) throw error
        throw transportFailure()
      }
      if (response.status === 429) throw rateLimitFailure()
      if (!response.ok) throw transportFailure()
      let payload: unknown
      try {
        payload = await response.json()
      } catch (error) {
        if (signal?.aborted) throw error
        if (deadline.aborted) throw transportFailure()
        throw malformedFailure()
      }
      const hits = hitsOf(payload)
      if (!hits) throw malformedFailure()
      return hits.length === 0 ? { outcome: 'not_found' } : { outcome: 'found', hits }
    }
  }
}
