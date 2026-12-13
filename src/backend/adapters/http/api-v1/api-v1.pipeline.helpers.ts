import type { OpenAPIHono } from '@hono/zod-openapi'
import { pipelineRoutes } from './api-v1.pipeline.schema'
import type { ApiV1Options } from './api-v1.types'

/** The analysis pipeline: reading it, saving one option of a step and clearing every step's model. */
export function registerPipelineRoutes(api: OpenAPIHono, { pipeline }: Pick<ApiV1Options, 'pipeline'>): void {
  api.openapi(pipelineRoutes.pipeline, async (c) => c.json(await pipeline.view(), 200))

  api.openapi(pipelineRoutes.savePipelineOption, async (c) => {
    const { step, option } = c.req.valid('param')
    return c.json(await pipeline.setOption(step, option, c.req.valid('json').value), 200)
  })

  api.openapi(pipelineRoutes.clearPipelineModels, async (c) => c.json(await pipeline.clearModels(), 200))
}
