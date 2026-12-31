import { createRoute, z } from '@hono/zod-openapi'
import type { StoredDocument } from '../../../ports/document-repository'
import type { AnalysisRepository } from '../../../ports/analysis-repository'
import { CORRECTION_INSTRUCTIONS_MAX_LENGTH } from '../../../profile/preferences'
import { conflictResponse, problemResponse } from '../problem'
import { refused, security } from './api-v1.constants'
import { DocumentIdSchema } from './api-v1.schema'
import type { JoinedSuggestion } from './api-v1.types'

/** JSON content of a schema. */
export function json<T extends z.ZodType>(schema: T, description: string) {
  return { description, content: { 'application/json': { schema } } }
}

/** The fields `keys` as nullable `type`s, so a schema of many of one kind states them once. */
export function nullableOf<T extends z.ZodType, K extends string>(type: T, keys: readonly K[]) {
  return Object.fromEntries(keys.map((key) => [key, type.nullable()])) as Record<K, z.ZodNullable<T>>
}

/** A page of a list: `total` is how many rows the filters leave in all. */
export function pageOf<T extends z.ZodType, E extends z.ZodRawShape = Record<never, never>>(
  item: T,
  name: string,
  extra?: E
) {
  return z.object({ items: z.array(item), total: z.number().int(), ...(extra ?? ({} as E)) }).openapi(name)
}

/** A read over a query: it answers `200` with `schema`, or `400` for a query that does not fit. */
export function readRoute<T extends z.ZodType, Q extends z.ZodObject>(read: {
  path: string
  summary: string
  query: Q
  schema: T
  description: string
}) {
  return createRoute({
    method: 'get',
    path: read.path,
    security,
    summary: read.summary,
    request: { query: read.query },
    responses: { 200: json(read.schema, read.description), ...refused }
  })
}

/**
 * The two routes of one stored setting at `path`: `read` answers it, and `save` stores it from a JSON `body` and
 * answers what was stored.
 */
export function settingRoutes<T extends z.ZodType, B extends z.ZodType>(
  path: string,
  schema: T,
  body: B,
  words: { read: string; save: string; answer: string }
) {
  const request = { body: { required: true, content: { 'application/json': { schema: body } } } }
  return {
    read: createRoute({
      method: 'get',
      path,
      security,
      summary: words.read,
      responses: { 200: json(schema, words.answer), 401: refused[401] }
    }),
    save: createRoute({
      method: 'put',
      path,
      security,
      summary: words.save,
      request,
      responses: { 200: json(schema, 'What was stored'), ...refused }
    })
  }
}

/** A required JSON request body of the given shape. */
function jsonBody<T extends z.ZodType>(schema: T) {
  return { required: true as const, content: { 'application/json': { schema } } }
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

/** A POST action over a named id, with its summary, answer schema and the errors the hub answers. */
export function idActionRoute<P extends z.ZodRawShape>(
  path: string,
  param: P,
  summary: string,
  schema: z.ZodType,
  answer: string,
  errors: { missing: string; conflict: string }
) {
  return createRoute({
    method: 'post',
    path,
    security,
    summary,
    request: { params: z.object(param) },
    responses: {
      200: json(schema, answer),
      ...refused,
      404: problemResponse(errors.missing),
      409: conflictResponse(errors.conflict)
    }
  })
}

/** A route the user's choice or comment on one card goes through: its JSON body, and the card it answers. */
export function cardRoute<B extends z.ZodType, A extends z.ZodType>(route: {
  path: string
  summary: string
  body: B
  answerSchema: A
  answer: string
  conflict?: string
}) {
  return createRoute({
    method: 'post',
    path: route.path,
    security,
    summary: route.summary,
    request: { params: z.object({ cardId: z.uuid() }), body: jsonBody(route.body) },
    responses: {
      200: json(route.answerSchema, route.answer),
      ...refused,
      404: problemResponse('No such card'),
      ...(route.conflict && { 409: conflictResponse(route.conflict) })
    }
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
