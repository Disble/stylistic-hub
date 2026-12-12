import type { API_SCOPES } from './module-tokens.constants'

/** One API route group. */
export type ApiScope = (typeof API_SCOPES)[number]
