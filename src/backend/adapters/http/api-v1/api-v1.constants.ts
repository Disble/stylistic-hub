import { problemResponse } from '../problem'

/** Largest request body: a whole novel is about 1 MB of text. */
export const MAX_BODY_BYTES = 10 * 1024 * 1024

/** Longest document title. */
export const TITLE_MAX_LENGTH = 255

/** Largest profile the hub accepts from an editor: far beyond any profile an analysis writes. */
export const PROFILE_MAX_LENGTH = 200_000

/** Longest request a user can put to the profile proposal, in characters. */
export const PROPOSAL_REQUEST_MAX_LENGTH = 4000

/** Most pictures one request to the profile proposal may carry. */
export const PROPOSAL_MAX_IMAGES = 4

/**
 * Longest base64 of one picture: about 1.5 MB of bytes, so four of them and the largest profile stay under
 * `MAX_BODY_BYTES`. The hub's window resizes a picture to fit before it sends it.
 */
export const PROPOSAL_IMAGE_MAX_LENGTH = 2_000_000

/** The picture types models read; the window re-encodes whatever the user attaches into one of them. */
export const PROPOSAL_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'] as const

/** The status of each domain problem. */
export const PROBLEM_STATUS = {
  not_found: 404,
  no_model: 409,
  conflict: 409,
  invalid_value: 422,
  quota: 429,
  connection: 502
} as const

/** The API's code for each domain problem: a value an option refuses is a failed validation, as for any other body. */
export const API_CODE = {
  not_found: 'not_found',
  no_model: 'no_model',
  conflict: 'conflict',
  invalid_value: 'validation_failed',
  quota: 'quota',
  connection: 'connection'
} as const

/** The RFC 9457 titles of the provider problem codes, published only by the inquiry route. */
export const PROVIDER_PROBLEM_TITLE = {
  quota: 'The model provider’s quota or usage limit is exhausted',
  connection: 'The model provider could not be reached'
} as const

/** Every route requires the hub token. */
export const security = [{ Bearer: [] }]

/** The answer of a request the API refused. */
export const refused = {
  400: problemResponse('The request does not match the API'),
  401: problemResponse('The hub token is missing or wrong')
}

/** What the proposal stream's events are, for the OpenAPI document (an event stream has no JSON schema). */
export const STREAM_DESCRIPTION = [
  'Takes the same body as the plain proposal plus optional `images`, at most 4, each `{ mimeType, data }` with `data` in base64 (an image-reading model is required: `400` otherwise). Answers `200` with `text/event-stream` once the document and the chosen model check out; an unknown document or no chosen model answers `404` or `409` as the plain proposal does.',
  'Events, in order, each with a JSON `data`:',
  '`stage` `{ "stage": "reading" | "waiting" | "thinking" | "writing" | "checking" }` when the proposal enters a stage the model or the hub really reached (a stage the model never reaches, such as `thinking` for a model that sends no thinking, is not sent);',
  '`thinking` `{ "text": string }` with a piece of what the model thought;',
  'then exactly one of `result` `{ "markdown": string, "summary": string }` or `problem` `{ "code": string, "detail": string }`.',
  'Closing the connection abandons the model call.'
].join('\n\n')
