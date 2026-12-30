import { readFileSync } from 'node:fs'
import type { CallToolResult, McpFetch } from '@earendil-works/pi-mcp'
import type { WebSearchHit, WebSearchResult, WebSearchSource } from '../../ports/research'
import {
  KEENABLE_MALFORMED_MESSAGE,
  KEENABLE_RATE_LIMIT_MESSAGE,
  KEENABLE_TRANSPORT_MESSAGE
} from '../keenable/keenable.constants'
import {
  EXA_FREE_LIMIT_MESSAGE,
  EXA_FREE_LIMIT_PREFIX,
  EXA_RATE_LIMITED_KEY,
  EXA_RATE_LIMIT_MESSAGE,
  EXA_RESULT_HEADER,
  EXA_RESULT_LIMIT,
  EXA_SEARCH_FAILED_MESSAGE,
  EXA_URL_HEADER
} from './exa.constants'
import type { ExaResultHeader } from './exa.types'

/** Reads `{"key": "..."}` from the author's Exa key file; missing, damaged, empty or multi-line means no key. */
export function readExaKeyFile(file: string | undefined): string | undefined {
  if (!file) return undefined
  try {
    const parsed: unknown = JSON.parse(readFileSync(file, 'utf8'))
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return undefined
    const key = (parsed as { key?: unknown }).key
    if (typeof key !== 'string') return undefined
    const trimmed = key.trim()
    return trimmed && !/[\r\n]/.test(trimmed) ? trimmed : undefined
  } catch {
    return undefined
  }
}

/** Text with every occurrence of the key replaced, so an echo never leaks it. */
export function withoutKey(text: string, key: string | undefined): string {
  return key ? text.split(key).join('[redacted]') : text
}

/** The caller signal combined with the transport's own signal, and redirects refused. */
export function fetchWithSignal(base: McpFetch, signal: AbortSignal | undefined): McpFetch {
  return (input, init) => {
    const combined = signal ? (init?.signal ? AbortSignal.any([signal, init.signal]) : signal) : init?.signal
    return base(input, {
      ...init,
      redirect: 'error',
      ...(combined ? { signal: combined } : {})
    })
  }
}

/** The detail of a tool error result when Exa sent text, or nothing. */
function toolErrorDetail(result: CallToolResult): string {
  return result.content
    .flatMap((block) => (block.type === 'text' ? [block.text] : []))
    .join('\n')
    .trim()
}

/** The fixed limit message; only the shared keyless endpoint calls it free. */
function limitMessage(hasKey: boolean): string {
  return hasKey ? EXA_RATE_LIMIT_MESSAGE : EXA_FREE_LIMIT_MESSAGE
}

/** Whether a tool error result is Exa's free-limit reply. */
function isFreeLimitReply(result: CallToolResult): boolean {
  return result.isError === true && toolErrorDetail(result).startsWith(EXA_FREE_LIMIT_PREFIX)
}

/** The single text block of a successful Exa reply; empty content is no results and anything else is a failure. */
export function replyText(result: CallToolResult, hasKey: boolean): string | undefined {
  if (isFreeLimitReply(result) || result._meta?.[EXA_RATE_LIMITED_KEY]) {
    throw new Error(limitMessage(hasKey))
  }
  if (result.isError === true) throw new Error(EXA_SEARCH_FAILED_MESSAGE)
  if (result.content.length === 0) return undefined
  const [first, ...rest] = result.content
  if (first?.type !== 'text' || rest.length > 0) throw new Error(EXA_SEARCH_FAILED_MESSAGE)
  return first.text
}

/** Whether an error from the MCP transport is an HTTP 429. */
function isHttpRateLimit(error: unknown): boolean {
  return typeof error === 'object' && error !== null && (error as { status?: unknown }).status === 429
}

/** The fixed failure for any search error, keeping a limit failure and never forwarding provider text. */
export function failureOf(error: unknown, hasKey: boolean): Error {
  const message = error instanceof Error ? error.message : ''
  if (message === EXA_FREE_LIMIT_MESSAGE || message === EXA_RATE_LIMIT_MESSAGE) {
    return error as Error
  }
  if (isHttpRateLimit(error)) return new Error(limitMessage(hasKey))
  return new Error(EXA_SEARCH_FAILED_MESSAGE)
}

/** A provider URL when it is http or https, else nothing. */
function webUrlOf(value: string): string | undefined {
  if (!/^https?:\/\//i.test(value)) return undefined
  try {
    new URL(value)
    return value
  } catch {
    return undefined
  }
}

/** The value of one header line, or nothing when the line does not start with that header. */
function headerValue(line: string | undefined, prefix: string): string | undefined {
  return line?.startsWith(prefix) ? line.slice(prefix.length).trim() : undefined
}

/**
 * Reads a complete result header at `start`, allowing a multi-line title between `Title:` and `URL:`.
 * A blank line, a separator or any other header line before `URL:`, or an incomplete header after it,
 * means no result starts here, so the existing complete-header safeguard stays in place.
 */
function readResultHeader(lines: readonly string[], start: number): ExaResultHeader | undefined {
  const titleLine = lines[start]
  if (!titleLine?.startsWith('Title:')) return undefined
  const titleLines = [headerValue(titleLine, 'Title:') ?? '']
  for (let line = start + 1; line < lines.length; line += 1) {
    const candidate = lines[line] ?? ''
    if (candidate.startsWith('URL:')) {
      const url = headerValue(candidate, 'URL:')
      if (url === undefined) return undefined
      if (!EXA_URL_HEADER.every((prefix, offset) => lines[line + 1 + offset]?.startsWith(prefix))) {
        return undefined
      }
      return {
        title: titleLines.join(' ').trim(),
        url,
        bodyStart: line + 1 + EXA_URL_HEADER.length
      }
    }
    if (
      candidate.trim() === '' ||
      candidate.trim() === '---' ||
      EXA_RESULT_HEADER.some((prefix) => candidate.startsWith(prefix))
    ) {
      return undefined
    }
    titleLines.push(candidate.trim())
  }
  return undefined
}

/** The first line index at or after `from` that is not blank, or the line count. */
function nextContentLine(lines: readonly string[], from: number): number {
  let index = from
  while (index < lines.length && lines[index]?.trim() === '') index += 1
  return index
}

/** The result title, using the host name when Exa sends N/A or an empty title. */
function titleOf(title: string, url: string | undefined): string {
  if (title && title !== 'N/A') return title
  return url ? new URL(url).hostname : title
}

/** A hit from the parsed title, raw URL and snippet lines. */
function hitOf(title: string, rawUrl: string, snippetLines: readonly string[]): WebSearchHit {
  const url = webUrlOf(rawUrl)
  const snippet = snippetLines.join('\n').trim()
  return { title: titleOf(title, url), ...(url ? { url } : {}), ...(snippet ? { snippet } : {}) }
}

/** The next header line when a separator at `index` is followed by a complete result header. */
function nextResultStart(lines: readonly string[], index: number): number | undefined {
  if (lines[index]?.trim() !== '---') return undefined
  const next = nextContentLine(lines, index + 1)
  return readResultHeader(lines, next) ? next : undefined
}

/** One result starting at `start`, and the next header line when another complete result follows. */
function parseBlockAt(
  lines: readonly string[],
  start: number
): { hit: WebSearchHit; next: number } | undefined {
  const header = readResultHeader(lines, start)
  if (!header) return undefined
  const snippetLines: string[] = []
  let next = lines.length
  for (let index = header.bodyStart; index < lines.length; index += 1) {
    const following = nextResultStart(lines, index)
    if (following !== undefined) {
      next = following
      break
    }
    snippetLines.push(lines[index] ?? '')
  }
  return { hit: hitOf(header.title, header.url, snippetLines), next }
}

/**
 * The hits of one Exa text reply, or nothing when it is not in the recognized block format.
 * A `---` line starts another result only when a complete Title/URL/Published/Author/Highlights header
 * follows it; otherwise it stays in the snippet. At most EXA_RESULT_LIMIT hits are returned.
 * Remaining limit: a page that copies that complete header after a `---` line cannot be told apart from
 * a real result, because the recorded reply carries only `content`, with no `structuredContent` or `_meta`.
 */
export function parseWebResults(text: string): WebSearchHit[] | undefined {
  const trimmed = text.trim()
  if (trimmed === '') return []
  const lines = trimmed.split(/\r?\n/)
  const hits: WebSearchHit[] = []
  let start = 0
  while (start < lines.length && hits.length < EXA_RESULT_LIMIT) {
    const parsed = parseBlockAt(lines, start)
    if (!parsed) return undefined
    hits.push(parsed.hit)
    start = parsed.next
    if (start < lines.length) start = nextContentLine(lines, start)
  }
  return hits
}

/** Whether an error is one of Exa's fixed limit failures. */
function isLimitFailure(error: unknown): error is Error {
  return (
    error instanceof Error &&
    (error.message === EXA_FREE_LIMIT_MESSAGE || error.message === EXA_RATE_LIMIT_MESSAGE)
  )
}

/** Whether a fixed failure message may be combined without forwarding arbitrary error text. */
function isSafeFailureMessage(message: string): boolean {
  return [
    EXA_FREE_LIMIT_MESSAGE,
    EXA_RATE_LIMIT_MESSAGE,
    EXA_SEARCH_FAILED_MESSAGE,
    KEENABLE_MALFORMED_MESSAGE,
    KEENABLE_RATE_LIMIT_MESSAGE,
    KEENABLE_TRANSPORT_MESSAGE
  ].includes(message)
}

/** The fixed combined failure when Exa and its backup both fail, keeping only safe messages. */
function fallbackFailure(quota: Error, backup: unknown): Error {
  const backupMessage = backup instanceof Error && isSafeFailureMessage(backup.message) ? backup.message : ''
  return new Error(backupMessage ? `${quota.message} ${backupMessage}` : quota.message)
}

/**
 * Wraps a web source so an injected backup is consulted only when Exa reports a rate limit. A normal
 * empty result or another failure passes unchanged. A backup failure keeps both fixed messages, so the
 * quota is never hidden and a backup rate, transport or malformed failure stays distinguishable.
 */
export function withQuotaFallback(primary: WebSearchSource, backup: WebSearchSource): WebSearchSource {
  return {
    async search(query, signal): Promise<WebSearchResult> {
      signal?.throwIfAborted()
      try {
        return await primary.search(query, signal)
      } catch (error) {
        if (!isLimitFailure(error)) throw error
        signal?.throwIfAborted()
        try {
          return await backup.search(query, signal)
        } catch (backupError) {
          signal?.throwIfAborted()
          throw fallbackFailure(error, backupError)
        }
      }
    }
  }
}
