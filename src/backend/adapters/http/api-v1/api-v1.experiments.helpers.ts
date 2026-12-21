import type { OpenAPIHono } from '@hono/zod-openapi'
import type { ExperimentsService } from '../../../experiments/experiments-service'
import type { z } from '@hono/zod-openapi'
import { CanvasCardSchema } from '../../../../shared/experiments'
import type { CanvasCard } from '../../../ports/experiment-repository'
import { experimentRoutes as routes } from './api-v1.experiments.schema'
import type { ApiV1Options } from './api-v1.types'

/** An experiment as the list shows it: its tests added up, so the list needs no result, and what it kept. */
function summaryOf(
  { tests, ...experiment }: Awaited<ReturnType<ExperimentsService['get']>>,
  cards: CanvasCard[]
) {
  const conclusion = cards.findLast(({ kind }) => kind === 'conclusion')
  return {
    ...experiment,
    kept: experiment.state === 'closed' && conclusion ? String(conclusion.data.headline) : null,
    testsRun: tests.filter(({ state }) => state !== 'planned').length,
    planned: tests.filter(({ state }) => state === 'planned').length,
    cost: tests.reduce((total, { result }) => total + (result?.cost ?? 0), 0)
  }
}

/**
 * A stored card as the route answers it. The adapters that wrote it checked its data against the schema of its
 * kind, so the stored card has the shape the route promises.
 */
function cardAnswer(card: CanvasCard): z.infer<typeof CanvasCardSchema> {
  return card as z.infer<typeof CanvasCardSchema>
}

/**
 * The experiments for the hub's own screens: the start from a suggestion, the list, one experiment with its tests, its
 * canvas, and the choice and the comment the user makes on a card, the start of a planned test, and the end of the
 * session. Starting is the only way a test spends: the agent's tools plan, and the user starts here.
 */
export function registerExperimentRoutes(
  api: OpenAPIHono,
  { experiments, canvas }: Pick<ApiV1Options, 'experiments' | 'canvas'>
): void {
  api.openapi(routes.open, async (c) => {
    const { name, suggestionId } = c.req.valid('json')
    const { id } = await experiments.open({ name, suggestionId })
    return c.json({ id }, 201)
  })
  api.openapi(routes.experiments, async (c) => {
    const all = await experiments.list()
    const summaries = await Promise.all(
      all.map(async ({ id }) => summaryOf(await experiments.get(id), await canvas.cards(id)))
    )
    return c.json({ experiments: summaries }, 200)
  })
  api.openapi(routes.experiment, async (c) => {
    const { experimentId } = c.req.valid('param')
    return c.json(await experiments.get(experimentId), 200)
  })
  api.openapi(routes.close, async (c) => {
    const { experimentId } = c.req.valid('param')
    return c.json(await experiments.close(experimentId), 200)
  })
  api.openapi(routes.testRecord, async (c) => {
    const { testId } = c.req.valid('param')
    const record = await experiments.record(testId)
    return c.json({ ...record, status: null, documentTitle: null }, 200)
  })
  api.openapi(routes.canvas, async (c) => {
    const { experimentId } = c.req.valid('param')
    return c.json({ cards: (await canvas.cards(experimentId)).map(cardAnswer) }, 200)
  })
  api.openapi(routes.choose, async (c) => {
    const { cardId } = c.req.valid('param')
    return c.json(cardAnswer(await canvas.choose(cardId, c.req.valid('json').choice)), 200)
  })
  api.openapi(routes.comment, async (c) => {
    const { cardId } = c.req.valid('param')
    return c.json(cardAnswer(await canvas.comment(cardId, c.req.valid('json').comment)), 200)
  })
  api.openapi(routes.startTest, async (c) => {
    const { testId } = c.req.valid('param')
    return c.json(await experiments.run(testId), 200)
  })
}
