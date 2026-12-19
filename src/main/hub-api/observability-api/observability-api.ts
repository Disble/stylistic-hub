import type { HubBridge } from '../../../shared/bridge'
import { CALL_TIMEOUT_MS } from '../hub-api.constants'
import type { HubConnection } from '../hub-api.types'
import { createHubClient } from '../hub-client'
import { OBSERVABILITY_PATH } from './observability-api.constants'
import { withQuery } from './observability-api.helpers'
import {
  AnalysesSchema,
  AnalysisDetailSchema,
  AuthorSchema,
  BreakdownSchema,
  RequestsSchema,
  SeriesSchema,
  SuggestionsSchema,
  TotalsSchema
} from './observability-api.schema'

/**
 * The observability routes of API v1 (`/observability`, docs/api.md) as the bridge's `observability` area,
 * through the hub's HTTPS client. Every answer is checked against what the screens draw; a failure rejects with
 * the API's own `detail` (an invalid query, an unknown analysis) or a plain sentence.
 */
export function createObservabilityApi(connection: HubConnection): HubBridge['observability'] {
  const { send, parse, succeed } = createHubClient(connection)

  /** Reads `path` and returns its answer, which must be what `schema` says. */
  const read = async <T>(
    path: string,
    schema: { safeParse(data: unknown): { success: true; data: T } | { success: false } }
  ): Promise<T> => {
    const response = await send({ path, timeoutMs: CALL_TIMEOUT_MS })
    succeed(response)
    const parsed = schema.safeParse(parse(response))
    if (!parsed.success) throw new Error('The hub server answered something this hub does not understand.')
    return parsed.data
  }

  return {
    totals: (filter) => read(withQuery(`${OBSERVABILITY_PATH}/totals`, filter), TotalsSchema),
    breakdown: async (query) =>
      (await read(withQuery(`${OBSERVABILITY_PATH}/breakdown`, query), BreakdownSchema)).rows,
    series: async (filter) =>
      (await read(withQuery(`${OBSERVABILITY_PATH}/series`, filter), SeriesSchema)).rows,
    author: (filter) => read(withQuery(`${OBSERVABILITY_PATH}/author`, filter), AuthorSchema),
    analyses: (query) => read(withQuery(`${OBSERVABILITY_PATH}/analyses`, query), AnalysesSchema),
    requests: (query) => read(withQuery(`${OBSERVABILITY_PATH}/requests`, query), RequestsSchema),
    suggestions: (query) => read(withQuery(`${OBSERVABILITY_PATH}/suggestions`, query), SuggestionsSchema),
    analysis: (analysisId) =>
      read(`${OBSERVABILITY_PATH}/analyses/${encodeURIComponent(analysisId)}`, AnalysisDetailSchema)
  }
}
