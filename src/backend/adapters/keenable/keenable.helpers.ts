import type { WebSearchHit } from '../../ports/research'
import {
  KEENABLE_MALFORMED_MESSAGE,
  KEENABLE_RATE_LIMIT_MESSAGE,
  KEENABLE_RESULT_LIMIT,
  KEENABLE_SNIPPET_MAX_LENGTH,
  KEENABLE_TRANSPORT_MESSAGE
} from './keenable.constants'
import { keenableReplySchema } from './keenable.schema'

/** The trimmed absolute http or https URL, or nothing. */
function httpUrlOf(value: string): string | undefined {
  const trimmed = value.trim()
  if (!trimmed) return undefined
  try {
    const { protocol } = new URL(trimmed)
    return protocol === 'http:' || protocol === 'https:' ? trimmed : undefined
  } catch {
    return undefined
  }
}

/** A trimmed snippet bounded to the requested maximum without splitting a surrogate pair. */
function snippetOf(value: string | null | undefined): string | undefined {
  const trimmed = value?.trim()
  if (!trimmed) return undefined
  if (trimmed.length <= KEENABLE_SNIPPET_MAX_LENGTH) return trimmed
  const last = trimmed.charCodeAt(KEENABLE_SNIPPET_MAX_LENGTH - 1)
  const end = last >= 0xd800 && last <= 0xdbff ? KEENABLE_SNIPPET_MAX_LENGTH - 1 : KEENABLE_SNIPPET_MAX_LENGTH
  return trimmed.slice(0, end)
}

/** The hits of one Keenable reply, or nothing when its JSON does not match the expected schema. */
export function hitsOf(reply: unknown): WebSearchHit[] | undefined {
  const parsed = keenableReplySchema.safeParse(reply)
  if (!parsed.success) return undefined
  return parsed.data.results.slice(0, KEENABLE_RESULT_LIMIT).map((result) => {
    const url = httpUrlOf(result.url)
    const title = result.title.trim()
    const snippet = snippetOf(result.snippet)
    return { title, ...(url ? { url } : {}), ...(snippet ? { snippet } : {}) }
  })
}

/** Fixed failure for Keenable's rate limit. */
export function rateLimitFailure(): Error {
  return new Error(KEENABLE_RATE_LIMIT_MESSAGE)
}

/** Fixed failure for a Keenable transport failure. */
export function transportFailure(): Error {
  return new Error(KEENABLE_TRANSPORT_MESSAGE)
}

/** Fixed failure for a Keenable reply that does not match the expected schema. */
export function malformedFailure(): Error {
  return new Error(KEENABLE_MALFORMED_MESSAGE)
}
