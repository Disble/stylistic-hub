import type { OpenAPIHono } from '@hono/zod-openapi'
import type { ExperimentsService } from '../../../experiments/experiments-service'
import { experimentRoutes as routes } from './api-v1.experiments.schema'
import type { ApiV1Options } from './api-v1.types'

/** An experiment as the list shows it: its tests added up, so the list needs no result. */
function summaryOf({ tests, ...experiment }: Awaited<ReturnType<ExperimentsService['get']>>) {
  return {
    ...experiment,
    testsRun: tests.filter(({ state }) => state !== 'planned').length,
    planned: tests.filter(({ state }) => state === 'planned').length,
    cost: tests.reduce((total, { result }) => total + (result?.cost ?? 0), 0)
  }
}

/**
 * The experiments for the hub's own screens: the list, one experiment with its tests, and the start of a planned
 * test. Starting is the only way a test spends: the agent's tools plan, and the user starts here.
 */
export function registerExperimentRoutes(
  api: OpenAPIHono,
  { experiments }: Pick<ApiV1Options, 'experiments'>
): void {
  api.openapi(routes.experiments, async (c) => {
    const all = await experiments.list()
    return c.json(
      { experiments: (await Promise.all(all.map(({ id }) => experiments.get(id)))).map(summaryOf) },
      200
    )
  })
  api.openapi(routes.experiment, async (c) =>
    c.json(await experiments.get(c.req.valid('param').experimentId), 200)
  )
  api.openapi(routes.startTest, async (c) => c.json(await experiments.run(c.req.valid('param').testId), 200))
}
