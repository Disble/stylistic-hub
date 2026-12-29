import { execFile } from 'node:child_process'
import type { SpecialistEntry, SpecialistSearchHit } from '../../ports/research'
import { DLEXA_FORMAT_FLAG, DLEXA_FORMAT_JSON } from './dlexa.constants'
import {
  dlexaFallbackSchema,
  dlexaLookupSchema,
  dlexaSearchSchema,
  type DlexaCandidate,
  type DlexaFallback,
  type DlexaLookupEntry
} from './dlexa.schema'
import type { DlexaProcessOptions, DlexaProcessOutput } from './dlexa.types'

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
        if (error) reject(error)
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

/** The entries of a successful lookup, or an empty list when there are none. */
export function entriesOf(lookup: unknown): SpecialistEntry[] | undefined {
  const parsed = dlexaLookupSchema.safeParse(lookup)
  if (!parsed.success) return undefined
  return (parsed.data.Entries ?? []).map(entryOf)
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
