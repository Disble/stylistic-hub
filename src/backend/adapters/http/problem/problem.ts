import type { z } from '@hono/zod-openapi'
import type { Context } from 'hono'
import type { ContentfulStatusCode } from 'hono/utils/http-status'
import { ConflictProblemSchema, ProblemSchema, TITLE } from './problem.constants'
import type { ApiProblemCode } from './problem.types'

/** Answers with an `application/problem+json` body. */
export function problem(
  c: Context,
  status: ContentfulStatusCode,
  code: ApiProblemCode,
  detail: string
): Response {
  const body: Omit<z.infer<typeof ProblemSchema>, 'code'> & { code: ApiProblemCode } = {
    type: `urn:stylistic:problem:${code}`,
    title: TITLE[code],
    status,
    detail,
    code
  }
  return c.body(JSON.stringify(body), status, { 'Content-Type': 'application/problem+json' })
}

/** A problem response for an OpenAPI route definition. */
export function problemResponse(description: string) {
  return { description, content: { 'application/problem+json': { schema: ProblemSchema } } }
}

/** A `conflict` problem response, kept apart from the shared Problem schema so its `code` enum never grows. */
export function conflictResponse(description: string) {
  return { description, content: { 'application/problem+json': { schema: ConflictProblemSchema } } }
}
