import { OpenAPIHono, z } from '@hono/zod-openapi'
import { bodyLimit } from 'hono/body-limit'
import { Problem } from '../../../analysis/errors'
import { problem } from '../problem'
import { API_CODE, MAX_BODY_BYTES, PROBLEM_STATUS, PROVIDER_PROBLEM_TITLE } from './api-v1.constants'
import {
  registerAnalysisRoutes,
  registerDocumentRoutes,
  registerPreferenceRoutes,
  registerStatusRoutes
} from './api-v1.routes.helpers'
import { registerExperimentRoutes } from './api-v1.experiments.helpers'
import { registerObservabilityRoutes } from './api-v1.observability.helpers'
import { registerPipelineRoutes } from './api-v1.pipeline.helpers'
import { registerProposalRoutes } from './api-v1.proposal.helpers'
import { inquiryPartialOf, inquiryStepsOf } from '../../../inquiry/progress'
import {
  inquiryAvailabilityRoute,
  inquiryProgressRoute,
  inquiryRoute,
  inquiryStopRoute
} from './api-v1.inquiry.schema'
import type { ApiV1Options } from './api-v1.types'

/**
 * API v1 over the analysis and feedback services. Request bodies and parameters are validated by
 * the same zod schemas `GET /openapi.json` publishes; a request that does not match gets a
 * `validation_failed` problem naming what is wrong.
 */
export function apiV1(options: ApiV1Options): OpenAPIHono {
  const api = new OpenAPIHono({
    defaultHook: (result, c) => {
      if (!result.success) return problem(c, 400, 'validation_failed', z.prettifyError(result.error))
      return undefined
    }
  })

  api.onError((error, c) => {
    if (error instanceof Problem) {
      if (error.code === 'quota' || error.code === 'connection') {
        const status = PROBLEM_STATUS[error.code]
        return c.body(
          JSON.stringify({
            type: `urn:stylistic:problem:${error.code}`,
            title: PROVIDER_PROBLEM_TITLE[error.code],
            status,
            detail: error.message,
            code: error.code
          }),
          status,
          { 'Content-Type': 'application/problem+json' }
        )
      }
      return problem(c, PROBLEM_STATUS[error.code], API_CODE[error.code], error.message)
    }
    throw error
  })

  api.use(
    '*',
    bodyLimit({
      maxSize: MAX_BODY_BYTES,
      onError: (c) => problem(c, 413, 'payload_too_large', `Requests are limited to ${MAX_BODY_BYTES} bytes.`)
    })
  )

  api.openapi(inquiryAvailabilityRoute, async (c) => {
    c.header('Cache-Control', 'no-store')
    try {
      const { models, defaultModel } = await options.inquiryModels()
      return c.json(
        {
          available: true as const,
          progress: true as const,
          alternatives: true as const,
          proposalText: true as const,
          models,
          defaultModel
        },
        200
      )
    } catch {
      return c.json(
        {
          available: true as const,
          progress: true as const,
          alternatives: true as const,
          proposalText: true as const
        },
        200
      )
    }
  })
  api.openapi(inquiryProgressRoute, (c) => {
    c.header('Cache-Control', 'no-store')
    const { progressId } = c.req.valid('param')
    const state = options.inquiryProgress?.(progressId) ?? null
    const partial = inquiryPartialOf(state)
    return c.json({ steps: inquiryStepsOf(state), ...(partial === undefined ? {} : { partial }) }, 200)
  })
  api.openapi(inquiryStopRoute, (c) => {
    options.inquire.stop?.(c.req.valid('param').progressId)
    return c.body(null, 204)
  })
  api.openapi(inquiryRoute, async (c) =>
    c.json(await options.inquire(c.req.valid('json'), c.req.raw.signal), 200)
  )
  registerStatusRoutes(api, options)
  registerDocumentRoutes(api, options)
  registerProposalRoutes(api, options)
  registerAnalysisRoutes(api, options)
  registerPreferenceRoutes(api, options)
  registerPipelineRoutes(api, options)
  registerObservabilityRoutes(api, options)
  registerExperimentRoutes(api, options)

  api.openAPIRegistry.registerComponent('securitySchemes', 'Bearer', {
    type: 'http',
    scheme: 'bearer',
    description: 'The hub token from the task pane’s `<meta name="stylistic-hub-token">`.'
  })
  api.doc31('/openapi.json', {
    openapi: '3.1.0',
    info: { title: 'Stylistic Hub API', version: '1' },
    servers: [{ url: '/api/v1' }]
  })

  return api
}
