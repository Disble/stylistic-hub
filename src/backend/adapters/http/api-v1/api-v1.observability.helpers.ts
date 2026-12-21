import type { OpenAPIHono } from '@hono/zod-openapi'
import type { z } from '@hono/zod-openapi'
import { Problem } from '../../../analysis/errors'
import { observabilityRoutes as routes } from './api-v1.observability.schema'
import { routes as apiRoutes } from './api-v1.routes.schema'
import type { ApiV1Options } from './api-v1.types'

/** The query of the route `name`, validated: what its handler and the MCP tool of the same name receive. */
type Query<K extends 'totals' | 'breakdown' | 'series' | 'author' | 'analyses' | 'requests' | 'suggestions'> =
  z.infer<(typeof routes)[K]['request']['query']>

/**
 * The reads of the record, one per route, as the routes answer them: validated input in, the answer's JSON out.
 * The routes and the MCP tools both call these, so they split their arguments and answer the same way.
 */
export function observabilityReads({ observability }: Pick<ApiV1Options, 'observability'>) {
  return {
    totals: (query: Query<'totals'>) => observability.totals(query),
    breakdown: async ({ by, ...filter }: Query<'breakdown'>) => ({
      rows: await observability.breakdown(filter, by)
    }),
    series: async (query: Query<'series'>) => ({ rows: await observability.series(query) }),
    author: (query: Query<'author'>) => observability.author(query),
    analyses: ({ limit, offset, search, ...filter }: Query<'analyses'>) =>
      observability.analyses(filter, { search }, { limit, offset }),
    requests: ({ limit, offset, minDurationMs, minRejected, search, sort, ...filter }: Query<'requests'>) =>
      observability.requests(filter, { minDurationMs, minRejected, search, sort }, { limit, offset }),
    suggestions: ({ limit, offset, decision, search, ...filter }: Query<'suggestions'>) =>
      observability.suggestions(filter, { decision, search }, { limit, offset }),
    /** The analysis `analysisId`; a `not_found` problem when nothing was recorded for it. */
    analysis: async (analysisId: string) => {
      const analysis = await observability.analysis(analysisId)
      if (!analysis) throw new Problem('not_found', `No analysis ${analysisId}: nothing was recorded for it.`)
      return analysis
    }
  }
}

/** What the backend recorded of its work: its totals, breakdowns and series, its lists, and one analysis. */
export function registerObservabilityRoutes(
  api: OpenAPIHono,
  options: Pick<ApiV1Options, 'observability' | 'agent'>
): void {
  const reads = observabilityReads(options)

  api.openapi(routes.totals, async (c) => c.json(await reads.totals(c.req.valid('query')), 200))
  api.openapi(routes.breakdown, async (c) => c.json(await reads.breakdown(c.req.valid('query')), 200))
  api.openapi(routes.series, async (c) => c.json(await reads.series(c.req.valid('query')), 200))
  api.openapi(routes.author, async (c) => c.json(await reads.author(c.req.valid('query')), 200))
  api.openapi(routes.analyses, async (c) => c.json(await reads.analyses(c.req.valid('query')), 200))
  api.openapi(routes.requests, async (c) => c.json(await reads.requests(c.req.valid('query')), 200))
  api.openapi(routes.suggestions, async (c) => c.json(await reads.suggestions(c.req.valid('query')), 200))
  api.openapi(routes.analysis, async (c) =>
    c.json(await reads.analysis(c.req.valid('param').analysisId), 200)
  )
  api.openapi(apiRoutes.agentConnection, (c) => c.json({ lastRequestAt: options.agent.lastRequestAt() }, 200))
}
