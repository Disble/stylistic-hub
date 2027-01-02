import {
  DEFAULT_SPECIALIST_SECTION,
  type SpecialistEntryResult,
  type SpecialistSearchResult,
  type SpecialistSource
} from '../../ports/research'
import { DLEXA_MAX_OUTPUT_BYTES, DLEXA_SEARCH_COMMAND, DLEXA_TIMEOUT_MS } from './dlexa.constants'
import {
  checkedQuery,
  dlexaArgs,
  entriesOf,
  fallbackOf,
  hitsOf,
  notFoundOf,
  parseDlexaJson,
  processFailureOf,
  runDlexaProcess,
  sourceFailure
} from './dlexa.helpers'
import type { DlexaSourceOptions } from './dlexa.types'

/**
 * Reads the RAE through the dlexa CLI, keeping its cache on. Searches and lookups of any of the
 * five RAE sections are run directly from an argument array without a shell, with a timeout, an
 * output limit and the caller's signal. A fallback kind other than `not_found`, a failed read and
 * an unrecognized answer reject, so the tool reports a source failure the model must disclose.
 */
export function createDlexaSource({
  executable,
  run = runDlexaProcess
}: DlexaSourceOptions): SpecialistSource {
  const ask = async (command: string, rawQuery: string, signal?: AbortSignal): Promise<unknown> => {
    const query = checkedQuery(rawQuery)
    let output
    try {
      output = await run(executable, dlexaArgs(command, query), {
        timeout: DLEXA_TIMEOUT_MS,
        maxBuffer: DLEXA_MAX_OUTPUT_BYTES,
        ...(signal ? { signal } : {})
      })
    } catch (error) {
      throw processFailureOf(error, signal)
    }
    return parseDlexaJson(output.stdout)
  }

  const resultOf = async <T>(
    command: string,
    rawQuery: string,
    signal: AbortSignal | undefined,
    itemsOf: (answer: unknown) => T[] | undefined,
    malformedMessage: string
  ): Promise<{ outcome: 'not_found'; nextLookup?: string } | { outcome: 'found'; items: T[] }> => {
    const answer = await ask(command, rawQuery, signal)
    const fallback = fallbackOf(answer)
    if (fallback) {
      if (fallback.kind !== 'not_found') throw sourceFailure(fallback)
      return notFoundOf(fallback)
    }
    const items = itemsOf(answer)
    if (!items) throw new Error(malformedMessage)
    if (items.length === 0) return { outcome: 'not_found' }
    return { outcome: 'found', items }
  }

  return {
    async search(query, signal): Promise<SpecialistSearchResult> {
      const result = await resultOf(
        DLEXA_SEARCH_COMMAND,
        query,
        signal,
        hitsOf,
        'dlexa devolvió una búsqueda con un formato no reconocido.'
      )
      return result.outcome === 'not_found' ? result : { outcome: 'found', hits: result.items }
    },

    async entry(term, signal, section = DEFAULT_SPECIALIST_SECTION): Promise<SpecialistEntryResult> {
      const result = await resultOf(
        section,
        term,
        signal,
        entriesOf,
        'dlexa devolvió una entrada con un formato no reconocido.'
      )
      return result.outcome === 'not_found' ? result : { outcome: 'found', entries: result.items }
    }
  }
}
