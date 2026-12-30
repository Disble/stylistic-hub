import { readFileSync } from 'node:fs'
import type { CallToolResult, McpFetch } from '@earendil-works/pi-mcp'
import type { WebSearchHit } from '../../ports/research'
import { EXA_RATE_LIMITED_KEY, EXA_RESULT_HEADER, EXA_RESULT_LIMIT } from './exa.constants'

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

/** A fresh error whose message, name, stack and string fields never contain the key. */
export function errorWithoutKey(error: unknown, key: string | undefined): Error {
  const source = error instanceof Error ? error : new Error(String(error))
  const safe = new Error(withoutKey(source.message, key))
  safe.name = withoutKey(source.name, key)
  if (source.stack) safe.stack = withoutKey(source.stack, key)
  for (const [name, value] of Object.entries(source)) {
    if (typeof value === 'string') Object.assign(safe, { [name]: withoutKey(value, key) })
  }
  return safe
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

/** The single text block of a successful Exa reply; empty content is no results and anything else is a failure. */
export function replyText(result: CallToolResult): string | undefined {
  if (result.isError === true) {
    const detail = toolErrorDetail(result)
    throw new Error(detail ? `Exa rechazó la búsqueda: ${detail}` : 'Exa rechazó la búsqueda.')
  }
  if (result._meta?.[EXA_RATE_LIMITED_KEY]) {
    throw new Error('Exa limitó la búsqueda por uso excesivo.')
  }
  if (result.content.length === 0) return undefined
  const [first, ...rest] = result.content
  if (first?.type !== 'text' || rest.length > 0) {
    throw new Error('Exa devolvió una búsqueda con un formato no reconocido.')
  }
  return first.text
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

/** Whether lines from `index` start with a complete result header in Exa's order. */
function isResultHeader(lines: readonly string[], index: number): boolean {
  return EXA_RESULT_HEADER.every((prefix, offset) => lines[index + offset]?.startsWith(prefix))
}

/** The first line index at or after `from` that is not blank, or the line count. */
function nextContentLine(lines: readonly string[], from: number): number {
  let index = from
  while (index < lines.length && lines[index]?.trim() === '') index += 1
  return index
}

/** A hit from the parsed title, raw URL and snippet lines. */
function hitOf(title: string, rawUrl: string, snippetLines: readonly string[]): WebSearchHit {
  const url = webUrlOf(rawUrl)
  const snippet = snippetLines.join('\n').trim()
  return { title, ...(url ? { url } : {}), ...(snippet ? { snippet } : {}) }
}

/** The next header line when a separator at `index` is followed by a complete result header. */
function nextResultStart(lines: readonly string[], index: number): number | undefined {
  if (lines[index]?.trim() !== '---') return undefined
  const next = nextContentLine(lines, index + 1)
  return isResultHeader(lines, next) ? next : undefined
}

/** One result starting at `start`, and the next header line when another complete result follows. */
function parseBlockAt(
  lines: readonly string[],
  start: number
): { hit: WebSearchHit; next: number } | undefined {
  if (!isResultHeader(lines, start)) return undefined
  const title = headerValue(lines[start], 'Title:')
  const rawUrl = headerValue(lines[start + 1], 'URL:')
  if (!title || rawUrl === undefined) return undefined
  const snippetLines: string[] = []
  let next = lines.length
  for (let index = start + EXA_RESULT_HEADER.length; index < lines.length; index += 1) {
    const following = nextResultStart(lines, index)
    if (following !== undefined) {
      next = following
      break
    }
    snippetLines.push(lines[index] ?? '')
  }
  return { hit: hitOf(title, rawUrl, snippetLines), next }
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
