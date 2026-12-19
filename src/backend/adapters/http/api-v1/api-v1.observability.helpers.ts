import type { OpenAPIHono } from '@hono/zod-openapi'
import { Problem } from '../../../analysis/errors'
import { observabilityRoutes as routes } from './api-v1.observability.schema'
import type { ApiV1Options } from './api-v1.types'

/** What the backend recorded of its work: its totals, breakdowns and series, its lists, and one analysis. */
export function registerObservabilityRoutes(
  api: OpenAPIHono,
  { observability }: Pick<ApiV1Options, 'observability'>
): void {
  api.openapi(routes.totals, async (c) => c.json(await observability.totals(c.req.valid('query')), 200))

  api.openapi(routes.breakdown, async (c) => {
    const { by, ...filter } = c.req.valid('query')
    return c.json({ rows: await observability.breakdown(filter, by) }, 200)
  })

  api.openapi(routes.series, async (c) =>
    c.json({ rows: await observability.series(c.req.valid('query')) }, 200)
  )

  api.openapi(routes.analyses, async (c) => {
    const { limit, offset, search, ...filter } = c.req.valid('query')
    return c.json(await observability.analyses(filter, { search }, { limit, offset }), 200)
  })

  api.openapi(routes.requests, async (c) => {
    const { limit, offset, minDurationMs, minRejected, search, sort, ...filter } = c.req.valid('query')
    return c.json(
      await observability.requests(filter, { minDurationMs, minRejected, search, sort }, { limit, offset }),
      200
    )
  })

  api.openapi(routes.suggestions, async (c) => {
    const { limit, offset, decision, search, ...filter } = c.req.valid('query')
    return c.json(await observability.suggestions(filter, { decision, search }, { limit, offset }), 200)
  })

  api.openapi(routes.analysis, async (c) => {
    const { analysisId } = c.req.valid('param')
    const analysis = await observability.analysis(analysisId)
    if (!analysis) throw new Problem('not_found', `No analysis ${analysisId}: nothing was recorded for it.`)
    return c.json(analysis, 200)
  })
}
