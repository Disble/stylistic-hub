import type { SpecialistEntryResult, SpecialistSearchResult, SpecialistSource } from '../../ports/research'
import {
  DLEXA_ENTRY_COMMAND,
  DLEXA_MAX_OUTPUT_BYTES,
  DLEXA_SEARCH_COMMAND,
  DLEXA_TIMEOUT_MS
} from './dlexa.constants'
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
 * Reads the RAE through the dlexa CLI, keeping its cache on. Lookups and searches are run directly
 * from an argument array without a shell, with a timeout, an output limit and the caller's signal.
 * A fallback kind other than `not_found` and an unrecognized answer reject, so the tool reports a
 * source failure the model must disclose.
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

  const resultOf = async (command: string, rawQuery: string, signal?: AbortSignal) => {
    const answer = await ask(command, rawQuery, signal)
    const fallback = fallbackOf(answer)
    if (!fallback) return { answer }
    if (fallback.kind !== 'not_found') throw sourceFailure(fallback)
    return { notFound: notFoundOf(fallback) }
  }

  return {
    async search(query, signal): Promise<SpecialistSearchResult> {
      const result = await resultOf(DLEXA_SEARCH_COMMAND, query, signal)
      if (result.notFound) return result.notFound
      const hits = hitsOf(result.answer)
      if (!hits) throw new Error('dlexa devolvió una búsqueda con un formato no reconocido.')
      if (hits.length === 0) return { outcome: 'not_found' }
      return { outcome: 'found', hits }
    },

    async entry(term, signal): Promise<SpecialistEntryResult> {
      const result = await resultOf(DLEXA_ENTRY_COMMAND, term, signal)
      if (result.notFound) return result.notFound
      const entries = entriesOf(result.answer)
      if (!entries) throw new Error('dlexa devolvió una entrada con un formato no reconocido.')
      if (entries.length === 0) return { outcome: 'not_found' }
      return { outcome: 'found', entries }
    }
  }
}
