/** The public keyless Keenable endpoint: the only host this adapter ever contacts. */
export const KEENABLE_SEARCH_URL = 'https://api.keenable.ai/v1/search/public'

/** The fixed application name sent with every Keenable request. */
export const KEENABLE_TITLE = 'Stylistic Hub'

/** The fixed goal sent with every search, so no author text leaves the computer. */
export const KEENABLE_OBJECTIVE =
  'Find authoritative general reference pages for an editorial writing doubt; prefer sources conceived for writing in Spanish by Spanish-speaking authors, publishers, universities and academies, not English manuals or their translations; avoid manuscript text.'

/** Most results asked of Keenable for one query. */
export const KEENABLE_RESULT_LIMIT = 5

/** Most snippet characters asked of Keenable for one result. */
export const KEENABLE_SNIPPET_MAX_LENGTH = 500

/** How long one Keenable request may take before it is stopped, in milliseconds. */
export const KEENABLE_TIMEOUT_MS = 20_000

/** Fixed failure message for Keenable's rate limit; provider text is never forwarded. */
export const KEENABLE_RATE_LIMIT_MESSAGE = 'Keenable alcanzó el límite de búsquedas.'

/** Fixed failure message for a Keenable transport failure; provider text is never forwarded. */
export const KEENABLE_TRANSPORT_MESSAGE = 'No se pudo contactar con Keenable.'

/** Fixed failure message for a Keenable reply that does not match the expected schema. */
export const KEENABLE_MALFORMED_MESSAGE = 'Keenable devolvió una respuesta no reconocida.'
