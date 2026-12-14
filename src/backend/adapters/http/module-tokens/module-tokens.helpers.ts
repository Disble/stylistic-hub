import { createHash, timingSafeEqual } from 'node:crypto'
import { API_SCOPES } from './module-tokens.constants'
import type { ApiScope } from './module-tokens.types'

/**
 * The scope of an API path: its first segment under `/api/v1`, except that starting an analysis
 * (`/documents/{id}/analyses`) belongs to `analyses`, while the list of running analyses
 * (`/analyses`) is the hub's own and belongs to none. Undefined for a path in no scope
 * (`/openapi.json`), which only the hub token reaches.
 */
export function scopeOf(path: string): ApiScope | undefined {
  const [, api, version, group, id, child] = path.split('/')
  if (api !== 'api' || version !== 'v1') return undefined
  if (group === 'documents' && child === 'analyses') return 'analyses'
  if (group === 'analyses' && id === undefined) return undefined
  return API_SCOPES.find((scope) => scope === group)
}

/** Compares two tokens in constant time, whatever their lengths. */
export function sameToken(a: string, b: string): boolean {
  const digest = (value: string) => createHash('sha256').update(value).digest()
  return timingSafeEqual(digest(a), digest(b))
}
