import { McpClient, StreamableHttpTransport } from '@earendil-works/pi-mcp'
import type { WebSearchResult, WebSearchSource } from '../../ports/research'
import {
  EXA_CLIENT_NAME,
  EXA_CLIENT_VERSION,
  EXA_MAX_OUTPUT_BYTES,
  EXA_MCP_URL,
  EXA_OBJECTIVE,
  EXA_RESULT_LIMIT,
  EXA_SEARCH_FAILED_MESSAGE,
  EXA_TIMEOUT_MS,
  EXA_TOOL_NAME
} from './exa.constants'
import { failureOf, fetchWithSignal, parseWebResults, replyText, withoutKey } from './exa.helpers'
import type { ExaSourceOptions } from './exa.types'

/**
 * Searches the open web through Exa's hosted MCP endpoint, using the existing MCP client and streamable
 * HTTP transport. Without a key the shared endpoint is called; an optional apiKey provider adds
 * `x-api-key`. Only the fixed endpoint receives the query, and URLs found are never fetched. Rate limits,
 * network failures, tool errors and unrecognized formats reject so the tool reports a source failure;
 * an empty result is a normal not_found.
 */
export function createExaSource({ apiKey, fetch: injected }: ExaSourceOptions = {}): WebSearchSource {
  const baseFetch = injected ?? globalThis.fetch

  return {
    async search(rawQuery, signal): Promise<WebSearchResult> {
      signal?.throwIfAborted()
      const key = apiKey?.()?.trim()
      const hasKey = Boolean(key)
      const transport = new StreamableHttpTransport({
        url: EXA_MCP_URL,
        ...(key ? { headers: { 'x-api-key': key } } : {}),
        openGetStream: false,
        maxMessageBytes: EXA_MAX_OUTPUT_BYTES,
        fetch: fetchWithSignal(baseFetch, signal)
      })
      const client = new McpClient({
        name: EXA_CLIENT_NAME,
        version: EXA_CLIENT_VERSION,
        requestTimeoutMs: EXA_TIMEOUT_MS,
        connectTimeoutMs: EXA_TIMEOUT_MS
      })
      try {
        await client.connect(transport)
        const result = await client.callTool(
          EXA_TOOL_NAME,
          {
            query: rawQuery.trim(),
            objective: EXA_OBJECTIVE,
            numResults: EXA_RESULT_LIMIT
          },
          signal ? { signal } : {}
        )
        const text = replyText(result, hasKey)
        const hits = text === undefined ? [] : parseWebResults(withoutKey(text, key))
        if (!hits) throw new Error(EXA_SEARCH_FAILED_MESSAGE)
        return hits.length === 0 ? { outcome: 'not_found' } : { outcome: 'found', hits }
      } catch (error) {
        throw failureOf(error, hasKey)
      } finally {
        try {
          await client.close()
        } catch {
          // Closing never changes the search result or failure already decided.
        }
      }
    }
  }
}
