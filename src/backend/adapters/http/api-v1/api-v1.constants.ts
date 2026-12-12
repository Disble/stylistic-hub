import { problemResponse } from '../problem'

/** Largest request body: a whole novel is about 1 MB of text. */
export const MAX_BODY_BYTES = 10 * 1024 * 1024

/** Longest document title. */
export const TITLE_MAX_LENGTH = 255

/** Largest profile the hub accepts from an editor: far beyond any profile an analysis writes. */
export const PROFILE_MAX_LENGTH = 200_000

/** Longest request a user can put to the profile proposal, in characters. */
export const PROPOSAL_REQUEST_MAX_LENGTH = 4000

/** The status of each domain problem. */
export const PROBLEM_STATUS = { not_found: 404, no_model: 409, conflict: 409 } as const

/** Every route requires the hub token. */
export const security = [{ Bearer: [] }]

/** The answer of a request the API refused. */
export const refused = {
  400: problemResponse('The request does not match the API'),
  401: problemResponse('The hub token is missing or wrong')
}
