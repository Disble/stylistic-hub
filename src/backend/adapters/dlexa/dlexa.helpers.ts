import { execFile } from 'node:child_process'
import type { SpecialistEntry, SpecialistSearchHit } from '../../ports/research'
import {
  DLEXA_FAILED_MESSAGE,
  DLEXA_FIXED_FAILURES,
  DLEXA_FORMAT_FLAG,
  DLEXA_FORMAT_JSON,
  DLEXA_NOT_FOUND_PROBLEM_CODES,
  DLEXA_START_FAILED_MESSAGE,
  DLEXA_START_FAILURE_CODES,
  DLEXA_TIMEOUT_MESSAGE,
  DLEXA_TOO_LARGE_MESSAGE
} from './dlexa.constants'
import {
  dlexaFallbackSchema,
  dlexaLookupSchema,
  dlexaSearchSchema,
  type DlexaCandidate,
  type DlexaFallback,
  type DlexaLookupEntry,
  type DlexaProblem
} from './dlexa.schema'
import type { DlexaProcessOptions, DlexaProcessOutput } from './dlexa.types'

/** A clean abort error that keeps the caller abort an abort without process details. */
function abortFailure(): Error {
  const error = new Error('The operation was aborted')
  error.name = 'AbortError'
  return error
}

/** A short fixed message for a dlexa process failure, never its path, arguments or stderr. */
export function processFailureOf(error: unknown, signal: AbortSignal | undefined): Error {
  const candidate = error as
    { code?: unknown; killed?: unknown; message?: unknown; name?: unknown } | undefined
  if (signal?.aborted || candidate?.name === 'AbortError' || candidate?.code === 'ABORT_ERR') {
    return abortFailure()
  }
  if (typeof candidate?.message === 'string' && DLEXA_FIXED_FAILURES.includes(candidate.message)) {
    return error instanceof Error ? error : new Error(candidate.message)
  }
  if (candidate?.code === 'ERR_CHILD_PROCESS_STDIO_MAXBUFFER') return new Error(DLEXA_TOO_LARGE_MESSAGE)
  if (candidate?.killed === true || candidate?.code === 'ETIMEDOUT') {
    return new Error(DLEXA_TIMEOUT_MESSAGE)
  }
  if (typeof candidate?.code === 'string' && DLEXA_START_FAILURE_CODES.includes(candidate.code)) {
    return new Error(DLEXA_START_FAILED_MESSAGE)
  }
  return new Error(DLEXA_FAILED_MESSAGE)
}

/** Runs the executable directly from an argument array, with no shell, timeout, output limit and signal. */
export function runDlexaProcess(
  executable: string,
  args: readonly string[],
  options: DlexaProcessOptions
): Promise<DlexaProcessOutput> {
  return new Promise((resolve, reject) => {
    execFile(
      executable,
      [...args],
      {
        encoding: 'utf8',
        timeout: options.timeout,
        maxBuffer: options.maxBuffer,
        shell: false,
        windowsHide: true,
        ...(options.signal ? { signal: options.signal } : {})
      },
      (error, stdout) => {
        if (error) reject(processFailureOf(error, options.signal))
        else resolve({ stdout })
      }
    )
  })
}

/** The trimmed query, refused when empty or when it could be read as a command-line flag. */
export function checkedQuery(value: string): string {
  const query = value.trim()
  if (query === '') throw new Error('La consulta a dlexa está vacía.')
  if (query.startsWith('-')) throw new Error('La consulta a dlexa no puede empezar con guion.')
  return query
}

/** The arguments of one dlexa command, keeping its own cache enabled. */
export function dlexaArgs(command: string, query: string): string[] {
  return [DLEXA_FORMAT_FLAG, DLEXA_FORMAT_JSON, command, query]
}

/** Parses stdout as JSON, reporting anything else as a source failure. */
export function parseDlexaJson(stdout: string): unknown {
  try {
    return JSON.parse(stdout)
  } catch {
    throw new Error('dlexa devolvió una respuesta que no es JSON válido.')
  }
}

/** The fallback envelope of an answer, or nothing when the answer is not one. */
export function fallbackOf(value: unknown): DlexaFallback | undefined {
  const parsed = dlexaFallbackSchema.safeParse(value)
  return parsed.success ? parsed.data : undefined
}

/** The next lookup a fallback suggests, trimmed and only when present. */
function nextLookupOf(fallback: DlexaFallback): string | undefined {
  const next = fallback.next_command?.trim()
  return next ? next : undefined
}

/** A source failure with the kind and detail dlexa reported, so the model can disclose it. */
export function sourceFailure(fallback: DlexaFallback): Error {
  const detail = fallback.message ?? fallback.detail
  return new Error(detail ? `dlexa ${fallback.kind}: ${detail}` : `dlexa ${fallback.kind}`)
}

/** The canonical URL when it is an absolute http or https address, else nothing. */
function httpUrlOf(value: string | undefined): string | undefined {
  const trimmed = value?.trim()
  if (!trimmed) return undefined
  try {
    const { protocol } = new URL(trimmed)
    return protocol === 'http:' || protocol === 'https:' ? trimmed : undefined
  } catch {
    return undefined
  }
}

/** The result of a fallback that means nothing was found, never an error. */
export function notFoundOf(fallback: DlexaFallback): {
  outcome: 'not_found'
  nextLookup?: string
} {
  const nextLookup = nextLookupOf(fallback)
  return { outcome: 'not_found', ...(nextLookup ? { nextLookup } : {}) }
}

/** The headword without its homograph digit, followed by the dictionary it belongs to. */
function entryTitleOf({ Headword, Article }: DlexaLookupEntry): string {
  const headword = (Headword ?? Article?.Lemma ?? '').trim().replace(/\d+$/, '')
  return Article?.Dictionary ? `${headword} (${Article.Dictionary})` : headword
}

/** One lookup entry as the port exposes it. */
function entryOf(entry: DlexaLookupEntry): SpecialistEntry {
  const url = httpUrlOf(entry.URL ?? entry.Article?.CanonicalURL)
  const consultedAt = entry.Article?.Citation?.ConsultedAt?.trim()
  return {
    title: entryTitleOf(entry),
    ...(url ? { url } : {}),
    text: entry.Content ?? '',
    ...(consultedAt ? { consultedAt } : {})
  }
}

/** A lookup problem that is not a normal miss becomes a source failure with its code and message. */
function problemFailureOf(problem: DlexaProblem): Error {
  const message = problem.message.trim()
  return new Error(message ? `dlexa ${problem.code}: ${message}` : `dlexa ${problem.code}`)
}

/** The entries of a successful lookup, or an empty list when there are none; a failed read rejects. */
export function entriesOf(lookup: unknown): SpecialistEntry[] | undefined {
  const parsed = dlexaLookupSchema.safeParse(lookup)
  if (!parsed.success) return undefined
  const entries = parsed.data.Entries ?? []
  if (entries.length > 0) return entries.map(entryOf)
  const failure = (parsed.data.Problems ?? []).find(
    (problem) => !DLEXA_NOT_FOUND_PROBLEM_CODES.includes(problem.code)
  )
  if (failure) throw problemFailureOf(failure)
  return []
}

/** One search candidate as the port exposes it. */
function hitOf(candidate: DlexaCandidate): SpecialistSearchHit {
  const title = (candidate.title ?? candidate.display_text ?? candidate.article_key ?? '').trim()
  const url = httpUrlOf(candidate.url)
  const snippet = candidate.snippet?.trim()
  const nextLookup = candidate.next_command?.trim()
  return {
    title,
    ...(url ? { url } : {}),
    ...(snippet ? { snippet } : {}),
    ...(nextLookup ? { nextLookup } : {})
  }
}

/** The hits of a successful search, or nothing when the answer is not a search result. */
export function hitsOf(answer: unknown): SpecialistSearchHit[] | undefined {
  const parsed = dlexaSearchSchema.safeParse(answer)
  if (!parsed.success) return undefined
  if (parsed.data.Outcome === 'no_results') return []
  return (parsed.data.Candidates ?? []).map(hitOf)
}
