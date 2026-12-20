import { createRoute, z } from '@hono/zod-openapi'
import {
  CanvasCardSchema as CardBase,
  CanvasSchema as CanvasBase,
  ChoiceBodySchema,
  CommentBodySchema,
  ExperimentDetailSchema as DetailSchema,
  ExperimentSummarySchema,
  TestSchema as TestBase
} from '../../../../shared/experiments'
import { conflictResponse, problemResponse } from '../problem'
import { refused, security } from './api-v1.constants'
import { cardRoute, json, resourceRoute } from './api-v1.helpers'

/** One test of an experiment. */
const TestSchema = TestBase.openapi('ExperimentTest')

/** One experiment with its tests, the newest last. */
const ExperimentDetailSchema = DetailSchema.openapi('Experiment')

/** The list of experiments, the one changed last first. */
const ExperimentListSchema = z
  .object({ experiments: z.array(ExperimentSummarySchema.openapi('ExperimentSummary')) })
  .openapi('Experiments')

/** One card of the canvas. */
const CardSchema = CardBase.openapi('CanvasCard')

/** The cards of an experiment's canvas, oldest first. */
const CanvasSchema = CanvasBase.openapi('Canvas')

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
  }),
  choose: cardRoute({
    path: '/experiments/cards/{cardId}/choice',
    summary: 'Store the option the user picked on a "Choose one" card, for the agent to read',
    body: ChoiceBodySchema,
    answerSchema: CardSchema,
    answer: 'The card, with the choice',
    conflict: 'The card is not a choice, or the choice is not one of its options'
  }),
  comment: cardRoute({
    path: '/experiments/cards/{cardId}/comment',
    summary: 'Store what the user wrote on a card, for the agent to read; it replaces the comment before',
    body: CommentBodySchema,
    answerSchema: CardSchema,
    answer: 'The card, with the comment'
  }),
  canvas: resourceRoute({
    method: 'get',
    path: '/experiments/{experimentId}/canvas',
    param: 'experimentId',
    summary: "The cards on an experiment's canvas, oldest first, with the choices the user made",
    schema: CanvasSchema,
    description: 'The canvas',
    missing: 'No such experiment'
  })
}
