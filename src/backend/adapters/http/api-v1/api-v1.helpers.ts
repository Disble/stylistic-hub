import { createRoute, z } from '@hono/zod-openapi'
import type { StoredDocument } from '../../../ports/document-repository'
import type { AnalysisRepository } from '../../../ports/analysis-repository'
import { CORRECTION_INSTRUCTIONS_MAX_LENGTH } from '../../../profile/preferences'
import { type conflictResponse, problemResponse } from '../problem'
import { refused, security } from './api-v1.constants'
import { DocumentIdSchema } from './api-v1.schema'
import type { JoinedSuggestion } from './api-v1.types'

/** JSON content of a schema. */
export function json<T extends z.ZodType>(schema: T, description: string) {
  return { description, content: { 'application/json': { schema } } }
}

/** A route on one resource named by a UUID, answering it or a `not_found` problem. */
export function resourceRoute<K extends string, T extends z.ZodType>(route: {
  method: 'get' | 'post'
  path: string
  param: K
  summary: string
  schema: T
  description: string
  missing: string
}) {
  return createRoute({
    method: route.method,
    path: route.path,
    security,
    summary: route.summary,
    request: { params: z.object({ [route.param]: z.uuid() } as Record<K, z.ZodUUID>) },
    responses: { 200: json(route.schema, route.description), ...refused, 404: problemResponse(route.missing) }
  })
}

/**
 * A route that takes a JSON body on one document, named by its UUID: it answers `status` with `answer`,
 * and the other responses it can give are `errors`. A request over the body limit is always `413`.
 */
export function documentBodyRoute<
  B extends z.ZodType,
  R extends z.ZodType,
  S extends 200 | 202,
  E extends Record<number, ReturnType<typeof problemResponse> | ReturnType<typeof conflictResponse>>
>(route: {
  method: 'post' | 'put'
  path: string
  summary: string
  body: B
  status: S
  answer: R
  description: string
  errors: E
}) {
  return createRoute({
    method: route.method,
    path: route.path,
    security,
    summary: route.summary,
    request: {
      params: z.object({ documentId: DocumentIdSchema }),
      body: { required: true, content: { 'application/json': { schema: route.body } } }
    },
    responses: {
      [route.status]: json(route.answer, route.description),
      ...refused,
      ...route.errors,
      413: problemResponse('The request is too large')
    } as { [K in S]: ReturnType<typeof json<R>> } & typeof refused &
      E & { 413: ReturnType<typeof problemResponse> }
  })
}

/** A document in the API's shape. */
export function answerDocument(document: StoredDocument) {
  return {
    id: document.documentKey,
    title: document.title,
    genre: document.genre,
    profile: { markdown: document.profileMarkdown, updatedAt: document.profileUpdatedAt }
  }
}

/** Preferences in the API's shape. */
export function answerPreferences(correctionInstructions: string | null) {
  return { correctionInstructions, correctionInstructionsMaxLength: CORRECTION_INSTRUCTIONS_MAX_LENGTH }
}

/** A suggestion id joined with what the hub stored under it, or flagged unknown. */
export function joinSuggestion(
  suggestions: Pick<AnalysisRepository, 'suggestion'>,
  id: string
): JoinedSuggestion {
  const found = suggestions.suggestion(id)
  if (!found) return { known: false }
  const { suggestion, ...where } = found
  return { known: true, stored: { ...suggestion, ...where } }
}
