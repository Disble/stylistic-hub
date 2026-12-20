import { createRoute, z } from '@hono/zod-openapi'
import {
  ExperimentDetailSchema as DetailSchema,
  ExperimentSummarySchema,
  TestSchema as TestBase
} from '../../../../shared/experiments'
import { conflictResponse, problemResponse } from '../problem'
import { refused, security } from './api-v1.constants'
import { json, resourceRoute } from './api-v1.helpers'

/** One test of an experiment. */
const TestSchema = TestBase.openapi('ExperimentTest')

/** One experiment with its tests, the newest last. */
const ExperimentDetailSchema = DetailSchema.openapi('Experiment')

/** The list of experiments, the one changed last first. */
const ExperimentListSchema = z
  .object({ experiments: z.array(ExperimentSummarySchema.openapi('ExperimentSummary')) })
  .openapi('Experiments')

/** The routes of the experiments, in no module scope: only the hub token reaches them, never the agent's. */
export const experimentRoutes = {
  experiments: createRoute({
    method: 'get',
    path: '/experiments',
    summary: 'The experiments, the one changed last first, with what their tests add up to',
    security,
    responses: { 200: json(ExperimentListSchema, 'The experiments'), 401: refused[401] }
  }),
  experiment: resourceRoute({
    method: 'get',
    path: '/experiments/{experimentId}',
    param: 'experimentId',
    summary: 'One experiment with its tests, the newest last',
    schema: ExperimentDetailSchema,
    description: 'The experiment',
    missing: 'No such experiment'
  }),
  startTest: createRoute({
    method: 'post',
    path: '/experiments/tests/{testId}/start',
    security,
    summary:
      'Start a planned test, which spends model tokens up to its estimate; it answers at once with the test running',
    request: { params: z.object({ testId: z.uuid() }) },
    responses: {
      200: json(TestSchema, 'The test, now running'),
      ...refused,
      404: problemResponse('No such test'),
      409: conflictResponse('The test is not planned: it already ran, so repeat it instead')
    }
  })
}
