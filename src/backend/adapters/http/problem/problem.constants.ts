import { z } from '@hono/zod-openapi'
import type { ApiProblemCode } from './problem.types'

/** RFC 9457 problem details, with the code the add-in reads. */
export const ProblemSchema = z
  .object({
    type: z.string(),
    title: z.string(),
    status: z.number().int(),
    detail: z.string(),
    code: z.enum([
      'unauthorized',
      'validation_failed',
      'not_found',
      'no_model',
      'payload_too_large',
      'internal_error'
    ])
  })
  .openapi('Problem')

/** The problem of a request that conflicts with the resource's state; only routes that can answer it publish it. */
export const ConflictProblemSchema = ProblemSchema.extend({ code: z.literal('conflict') }).openapi(
  'ConflictProblem'
)

/** The title of each code, as RFC 9457 wants one per problem type. */
export const TITLE: Record<ApiProblemCode, string> = {
  unauthorized: 'The hub token is missing or wrong',
  validation_failed: 'The request does not match the API',
  not_found: 'Not found',
  no_model: 'No AI model is chosen',
  conflict: 'The resource changed since it was read',
  payload_too_large: 'The request is too large',
  internal_error: 'The hub failed'
}
