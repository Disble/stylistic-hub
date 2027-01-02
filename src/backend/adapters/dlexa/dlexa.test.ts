import { describe, expect, it } from 'vitest'
import { DLEXA_MAX_OUTPUT_BYTES, DLEXA_TIMEOUT_MS } from './dlexa.constants'
import type { DlexaProcessOptions, DlexaProcessRunner } from './dlexa.types'
import { createDlexaSource } from './index'

/** The DPD lookup JSON recorded from `dlexa --format json dpd tilde` (testdata/dpd/tilde.json.golden). */
const LOOKUP_JSON = JSON.stringify({
  Request: { Query: 'tilde', Format: 'json', Sources: null, NoCache: false },
  Entries: [
    {
      ID: 'dpd:tilde#tilde',
      Headword: 'tilde1',
      Summary: 'Diccionario panhispánico de dudas',
      Content: '1. La tilde permite distinguir ciertos usos en la escritura actual.',
      Source: 'dpd',
      URL: 'https://www.rae.es/dpd/tilde',
      Metadata: { entry_id: 'tilde', normalized_by: 'dpd' },
      Article: {
        Dictionary: 'Diccionario panhispánico de dudas',
        Edition: '2.ª edición',
        Lemma: 'tilde',
        CanonicalURL: 'https://www.rae.es/dpd/tilde',
        Sections: [],
        Citation: {
          SourceLabel: 'Real Academia Española y Asociación de Academias de la Lengua Española',
          CanonicalURL: 'https://www.rae.es/dpd/tilde',
          Edition: '2.ª edición',
          ConsultedAt: '10/03/2026',
          Text: 'Real Academia Española y Asociación de Academias de la Lengua Española: Diccionario panhispánico de dudas (DPD) [en línea], https://www.rae.es/dpd/tilde, 2.ª edición. [Consulta: 10/03/2026].'
        }
      }
    },
    {
      ID: 'dpd:tilde#tilde2',
      Headword: 'tilde2',
      Summary: 'Diccionario panhispánico de dudas',
      Content: '2. En casos enfáticos o diacríticos, la grafía histórica puede mantenerse como referencia.',
      Source: 'dpd',
      URL: 'https://www.rae.es/dpd/tilde',
      Metadata: { entry_id: 'tilde2', normalized_by: 'dpd' },
      Article: {
        Dictionary: 'Diccionario panhispánico de dudas',
        Edition: '2.ª edición',
        Lemma: 'tilde',
        CanonicalURL: 'https://www.rae.es/dpd/tilde',
        Sections: [],
        Citation: {
          SourceLabel: 'Real Academia Española y Asociación de Academias de la Lengua Española',
          CanonicalURL: 'https://www.rae.es/dpd/tilde',
          Edition: '2.ª edición',
          ConsultedAt: '10/03/2026',
          Text: 'Real Academia Española y Asociación de Academias de la Lengua Española: Diccionario panhispánico de dudas (DPD) [en línea], https://www.rae.es/dpd/tilde, 2.ª edición. [Consulta: 10/03/2026].'
        }
      }
    }
  ],
  Warnings: null,
  Problems: null,
  Sources: null,
  CacheHit: false,
  GeneratedAt: '0001-01-01T00:00:00Z'
})

/** The search JSON shape of `internal/render/search_json.go`, with candidates from dlexa's search testdata. */
const SEARCH_JSON = JSON.stringify({
  Request: { Query: 'guion', Format: 'json', Sources: null, NoCache: false },
  Candidates: [
    {
      raw_label_html: '<strong>guion</strong>',
      display_text: 'guion',
      article_key: 'guion',
      title: 'guion',
      snippet: 'Entrada normativa sobre guion.',
      module: 'dpd',
      id: 'guion',
      next_command: 'dlexa dpd guion',
      deferred: false,
      classification: 'dpd-entry',
      source_hint: 'Diccionario panhispánico de dudas',
      url: 'https://www.rae.es/dpd/guion'
    },
    {
      raw_label_html: '<strong>La conjunción o, siempre sin tilde</strong>',
      display_text: 'La conjunción o, siempre sin tilde',
      article_key: 'la-conjuncion-o-siempre-sin-tilde',
      title: 'La conjunción o, siempre sin tilde',
      snippet: 'Artículo lingüístico sobre la conjunción o.',
      module: 'espanol-al-dia',
      id: 'la-conjuncion-o-siempre-sin-tilde',
      next_command: 'dlexa espanol-al-dia la-conjuncion-o-siempre-sin-tilde',
      deferred: false,
      classification: 'article',
      source_hint: 'Español al día'
    }
  ],
  Outcome: 'results',
  Warnings: null,
  Problems: null,
  CacheHit: false,
  GeneratedAt: '0001-01-01T00:00:00Z'
})

/** The recorded GTG lookup JSON for `dlexa --format json gtg sujeto-tácito`. */
const GTG_LOOKUP_JSON = JSON.stringify({
  Request: { Query: 'sujeto-tácito', Format: 'json', Sources: ['gtg'], NoCache: false },
  Entries: [
    {
      Headword: 'sujeto tácito',
      Content: 'El sujeto tácito es un sujeto no expreso.',
      URL: 'https://www.rae.es/gtg/sujeto-t%C3%A1cito',
      Article: {
        Dictionary: 'Glosario de términos gramaticales',
        Lemma: 'sujeto tácito',
        Citation: { ConsultedAt: '2027-01-01' }
      }
    }
  ],
  Problems: null
})

/** A recorded search whose candidates cover the five RAE sections the read tool can open. */
const RECORDED_SEARCH_JSON = JSON.stringify({
  Request: { Query: 'tilde', Format: 'json', Sources: null, NoCache: false },
  Candidates: [
    { title: 'tilde', next_command: 'dlexa dpd tilde' },
    { title: 'sujeto tácito', next_command: 'dlexa gtg sujeto-tácito' },
    {
      title: 'Tilde en las mayúsculas',
      next_command: 'dlexa espanol-al-dia tilde-en-las-mayusculas'
    },
    {
      title: 'Adverbios en -mente',
      next_command: 'dlexa duda-linguistica cuando-se-escriben-con-tilde-los-adverbios-en-mente'
    },
    {
      title: 'Preguntas frecuentes',
      next_command: 'dlexa noticia preguntas-frecuentes-tilde-en-las-mayusculas'
    },
    { title: 'Otra', next_command: 'dlexa search tilde' }
  ],
  Outcome: 'results'
})

/** A fallback envelope as dlexa prints it with exit status 0. */
function fallback(fields: Record<string, unknown>): string {
  return JSON.stringify({ format: 'json', ...fields })
}

/** A fake process runner that returns `stdout` and records every call. */
function runnerReturning(stdout: string) {
  const calls: { executable: string; args: readonly string[]; options: DlexaProcessOptions }[] = []
  const run: DlexaProcessRunner = async (executable, args, options) => {
    calls.push({ executable, args, options })
    return { stdout }
  }
  return { run, calls }
}

/** The adapter over a fake runner answering every command with `stdout`. */
function sourceAnswering(stdout: string, executable = 'C:/hub/dlexa.exe') {
  const { run, calls } = runnerReturning(stdout)
  return { source: createDlexaSource({ executable, run }), calls }
}

describe('dlexa specialist source', () => {
  it('searches without a shell or cache bypass and parses the mixed-case search JSON', async () => {
    const { source, calls } = sourceAnswering(SEARCH_JSON)
    const signal = new AbortController().signal

    const result = await source.search('  guion  ', signal)

    expect(result).toEqual({
      outcome: 'found',
      hits: [
        {
          title: 'guion',
          url: 'https://www.rae.es/dpd/guion',
          snippet: 'Entrada normativa sobre guion.',
          nextLookup: 'dlexa dpd guion'
        },
        {
          title: 'La conjunción o, siempre sin tilde',
          snippet: 'Artículo lingüístico sobre la conjunción o.',
          nextLookup: 'dlexa espanol-al-dia la-conjuncion-o-siempre-sin-tilde'
        }
      ]
    })
    expect(calls).toHaveLength(1)
    expect(calls[0]?.executable).toBe('C:/hub/dlexa.exe')
    expect(calls[0]?.args).toEqual(['--format', 'json', 'search', 'guion'])
    expect(calls[0]?.args).not.toContain('--no-cache')
    expect(calls[0]?.options).toMatchObject({
      timeout: DLEXA_TIMEOUT_MS,
      maxBuffer: DLEXA_MAX_OUTPUT_BYTES,
      signal
    })
  })

  it('reads one DPD entry and keeps the PascalCase fields and citation of the recorded lookup', async () => {
    const { source, calls } = sourceAnswering(LOOKUP_JSON)

    const result = await source.entry('tilde')

    expect(result).toEqual({
      outcome: 'found',
      entries: [
        {
          title: 'tilde (Diccionario panhispánico de dudas)',
          url: 'https://www.rae.es/dpd/tilde',
          text: '1. La tilde permite distinguir ciertos usos en la escritura actual.',
          consultedAt: '10/03/2026'
        },
        {
          title: 'tilde (Diccionario panhispánico de dudas)',
          url: 'https://www.rae.es/dpd/tilde',
          text: '2. En casos enfáticos o diacríticos, la grafía histórica puede mantenerse como referencia.',
          consultedAt: '10/03/2026'
        }
      ]
    })
    expect(calls[0]?.args).toEqual(['--format', 'json', 'dpd', 'tilde'])
    expect(calls[0]?.options).not.toHaveProperty('signal')
  })

  it.each(['dpd', 'gtg', 'espanol-al-dia', 'duda-linguistica', 'noticia'] as const)(
    'opens the %s section with its own dlexa command',
    async (section) => {
      const { source, calls } = sourceAnswering(GTG_LOOKUP_JSON)

      await source.entry('sujeto-tácito', undefined, section)

      expect(calls[0]?.args).toEqual(['--format', 'json', section, 'sujeto-tácito'])
    }
  )

  it('returns a GTG entry with its title, URL and consultation date', async () => {
    const { source, calls } = sourceAnswering(GTG_LOOKUP_JSON)

    expect(await source.entry('sujeto-tácito', undefined, 'gtg')).toEqual({
      outcome: 'found',
      entries: [
        {
          title: 'sujeto tácito (Glosario de términos gramaticales)',
          url: 'https://www.rae.es/gtg/sujeto-t%C3%A1cito',
          text: 'El sujeto tácito es un sujeto no expreso.',
          consultedAt: '2027-01-01'
        }
      ]
    })
    expect(calls[0]?.args).toEqual(['--format', 'json', 'gtg', 'sujeto-tácito'])
  })

  it('leaves every next_command of a recorded search in a section read_rae_entry can open', async () => {
    const { source } = sourceAnswering(RECORDED_SEARCH_JSON)

    const result = await source.search('tilde')
    const hits = result.outcome === 'found' ? result.hits : []
    const sections = hits
      .map((hit) => hit.nextLookup?.match(/^dlexa (\S+) /)?.[1])
      .filter((section): section is string => section !== undefined && section !== 'search')

    expect(new Set(sections)).toEqual(
      new Set(['dpd', 'gtg', 'espanol-al-dia', 'duda-linguistica', 'noticia'])
    )
  })

  it('rejects a failed article read as a source failure, not as nothing found', async () => {
    const { source } = sourceAnswering(
      JSON.stringify({
        Request: {
          Query: 'cuando-se-escriben-con-tilde-los-adverbios-en-mente',
          Format: 'json',
          Sources: ['duda-linguistica'],
          NoCache: false
        },
        Entries: null,
        Warnings: null,
        Problems: [
          {
            code: 'article_fetch_failed',
            message:
              'fetch duda-linguistica document: requests to the RAE are paused after status 403; retry in 10m0s',
            source: 'duda-linguistica',
            severity: 'error'
          }
        ],
        Sources: null,
        CacheHit: false,
        GeneratedAt: '2027-01-01T21:57:12.5252663Z'
      })
    )

    await expect(
      source.entry('cuando-se-escriben-con-tilde-los-adverbios-en-mente', undefined, 'duda-linguistica')
    ).rejects.toThrow(
      'dlexa article_fetch_failed: fetch duda-linguistica document: requests to the RAE are paused after status 403; retry in 10m0s'
    )
  })

  it('keeps a genuine article miss as nothing found', async () => {
    const { source } = sourceAnswering(
      JSON.stringify({
        Entries: null,
        Problems: [
          {
            code: 'article_not_found',
            message: 'article not found for "la-conjuncion-o-siempre-sin-tilde"',
            source: 'espanol-al-dia',
            severity: 'error'
          }
        ]
      })
    )

    expect(await source.entry('la-conjuncion-o-siempre-sin-tilde', undefined, 'espanol-al-dia')).toEqual({
      outcome: 'not_found'
    })
  })

  it.each(['dpd_not_found', 'article_not_found'])(
    'treats the %s problem code as nothing found',
    async (code) => {
      const { source } = sourceAnswering(
        JSON.stringify({
          Entries: null,
          Problems: [{ code, message: 'no encontrado', source: 'gtg', severity: 'error' }]
        })
      )

      expect(await source.entry('inexistente', undefined, 'gtg')).toEqual({ outcome: 'not_found' })
    }
  )

  it.each(['dpd_fetch_failed', 'article_extract_failed', 'source_lookup_failed'])(
    'rejects the non-miss problem code %s as a source failure',
    async (code) => {
      const { source } = sourceAnswering(
        JSON.stringify({
          Entries: null,
          Problems: [{ code, message: 'falló la lectura', source: 'gtg', severity: 'error' }]
        })
      )

      await expect(source.entry('sujeto-tácito', undefined, 'gtg')).rejects.toThrow(
        `dlexa ${code}: falló la lectura`
      )
    }
  )

  it('returns entries even when problems are present', async () => {
    const { source } = sourceAnswering(
      JSON.stringify({
        Entries: [
          {
            Headword: 'sujeto tácito',
            Content: 'El sujeto tácito es un sujeto no expreso.',
            URL: 'https://www.rae.es/gtg/sujeto-t%C3%A1cito'
          }
        ],
        Problems: [
          { code: 'article_fetch_failed', message: 'otra fuente falló', source: 'dpd', severity: 'error' }
        ]
      })
    )

    expect(await source.entry('sujeto-tácito', undefined, 'gtg')).toEqual({
      outcome: 'found',
      entries: [
        {
          title: 'sujeto tácito',
          url: 'https://www.rae.es/gtg/sujeto-t%C3%A1cito',
          text: 'El sujeto tácito es un sujeto no expreso.'
        }
      ]
    })
  })

  it('leaves room for the longest DPD answers, which repeat the article several times', () => {
    // `dlexa --format json dpd solo` printed 3,917,972 bytes for about 48,000 characters of text.
    expect(DLEXA_MAX_OUTPUT_BYTES).toBeGreaterThan(3_917_972)
  })

  it('treats not_found fallback as a normal result with the suggested next lookup', async () => {
    const { source } = sourceAnswering(
      fallback({
        kind: 'not_found',
        module: 'dpd',
        query: 'zzzzz',
        message: 'No se encontró contenido en este módulo.',
        next_command: 'dlexa search zzzzz'
      })
    )

    expect(await source.entry('zzzzz')).toEqual({
      outcome: 'not_found',
      nextLookup: 'dlexa search zzzzz'
    })
  })

  it('treats an empty answer as nothing found, without inventing a next lookup', async () => {
    const lookup = sourceAnswering(JSON.stringify({ Entries: null }))
    const search = sourceAnswering(JSON.stringify({ Outcome: 'no_results', Candidates: null }))
    const empty = sourceAnswering(JSON.stringify({ Outcome: 'results', Candidates: null }))

    expect(await lookup.source.entry('zzzzz')).toEqual({ outcome: 'not_found' })
    expect(await search.source.search('zzzzz')).toEqual({ outcome: 'not_found' })
    expect(await empty.source.search('zzzzz')).toEqual({ outcome: 'not_found' })
  })

  it('returns a not_found fallback without a next lookup and reports a detail-only failure', async () => {
    const withoutCommand = sourceAnswering(fallback({ kind: 'not_found' }))
    const blankCommand = sourceAnswering(fallback({ kind: 'not_found', next_command: '   ' }))
    const detailOnly = sourceAnswering(fallback({ kind: 'upstream_unavailable', detail: 'solo detalle' }))

    expect(await withoutCommand.source.entry('zzzzz')).toEqual({ outcome: 'not_found' })
    expect(await blankCommand.source.search('zzzzz')).toEqual({ outcome: 'not_found' })
    await expect(detailOnly.source.entry('tilde')).rejects.toThrow('solo detalle')
  })

  it('reads entries and candidates that omit optional fields', async () => {
    const lookup = sourceAnswering(
      JSON.stringify({
        Entries: [
          {
            Article: {
              Lemma: 'lemma',
              CanonicalURL: 'https://www.rae.es/dpd/lemma',
              Citation: {}
            }
          },
          { Content: 'sin titulo ni url' },
          { Headword: 'vacio', Article: { Citation: { ConsultedAt: '   ' } } }
        ]
      })
    )
    const search = sourceAnswering(
      JSON.stringify({
        Outcome: 'results',
        Candidates: [{ display_text: 'Display' }, { article_key: 'clave' }, {}]
      })
    )

    expect(await lookup.source.entry('lemma')).toEqual({
      outcome: 'found',
      entries: [
        { title: 'lemma', url: 'https://www.rae.es/dpd/lemma', text: '' },
        { title: '', text: 'sin titulo ni url' },
        { title: 'vacio', text: '' }
      ]
    })
    expect(await search.source.search('x')).toEqual({
      outcome: 'found',
      hits: [{ title: 'Display' }, { title: 'clave' }, { title: '' }]
    })
  })

  it.each(['syntax', 'rate_limited', 'upstream_unavailable', 'parse_failure', 'other'])(
    'reports the fallback kind %s as a source failure',
    async (kind) => {
      const { source } = sourceAnswering(fallback({ kind, message: 'falló la consulta', detail: 'detalle' }))

      await expect(source.entry('tilde')).rejects.toThrow(kind)
    }
  )

  it('reports a fallback without a message by its kind, and a broken answer as a source failure', async () => {
    const withoutMessage = sourceAnswering(fallback({ kind: 'upstream_unavailable' }))
    const broken = sourceAnswering('not json')
    const unknown = sourceAnswering(JSON.stringify({ Unexpected: true }))

    await expect(withoutMessage.source.search('tilde')).rejects.toThrow('upstream_unavailable')
    await expect(broken.source.entry('tilde')).rejects.toThrow(/JSON/)
    await expect(unknown.source.search('tilde')).rejects.toThrow(/reconoc/)
    await expect(unknown.source.entry('tilde')).rejects.toThrow(/reconoc/)
  })

  it('drops URLs that are not http or https from both search and lookup results', async () => {
    const lookup = sourceAnswering(
      JSON.stringify({
        Entries: [
          {
            Headword: 'malo',
            Content: 'texto',
            URL: 'javascript:alert(1)',
            Article: { CanonicalURL: 'file:///tmp/malo' }
          }
        ]
      })
    )
    const search = sourceAnswering(
      JSON.stringify({
        Outcome: 'results',
        Candidates: [
          { title: 'malo', url: 'not a url' },
          { title: 'otro', url: 'data:text/html,x' }
        ]
      })
    )

    expect(await lookup.source.entry('malo')).toEqual({
      outcome: 'found',
      entries: [{ title: 'malo', text: 'texto' }]
    })
    expect(await search.source.search('malo')).toEqual({
      outcome: 'found',
      hits: [{ title: 'malo' }, { title: 'otro' }]
    })
  })

  it('refuses an empty query or one that begins with a dash before running the executable', async () => {
    const { source, calls } = sourceAnswering(SEARCH_JSON)

    await expect(source.search('   ')).rejects.toThrow(/vacía/)
    await expect(source.search(' -tilde')).rejects.toThrow(/guion/)
    await expect(source.entry('-tilde')).rejects.toThrow(/guion/)
    expect(calls).toEqual([])
  })

  it('reports short fixed process errors without the executable, arguments or stderr', async () => {
    const leaked = 'C:/secret/dlexa.exe --format json dpd tilde\nstderr boom'
    const cases: [Record<string, unknown>, string][] = [
      [{ code: 'ENOENT' }, 'No se pudo iniciar dlexa.'],
      [{ killed: true, signal: 'SIGTERM' }, 'dlexa tardó demasiado.'],
      [{ code: 'ERR_CHILD_PROCESS_STDIO_MAXBUFFER' }, 'La respuesta de dlexa superó el límite de tamaño.'],
      [{ cmd: leaked, stderr: leaked }, 'dlexa falló.']
    ]
    for (const [fields, expected] of cases) {
      const source = createDlexaSource({
        executable: 'C:/secret/dlexa.exe',
        run: async () => {
          throw Object.assign(new Error(leaked), fields)
        }
      })
      const failure = await source.entry('tilde').catch((error: Error) => error)
      expect(failure).toBeInstanceOf(Error)
      expect((failure as Error).message).toBe(expected)
      expect(String(failure)).not.toContain('secret')
      expect(String(failure)).not.toContain('tilde')
      expect(String(failure)).not.toContain('stderr')
      expect((failure as { stderr?: string }).stderr).toBeUndefined()
    }
  })

  it('keeps a caller abort as an abort', async () => {
    const abort = Object.assign(new Error('The operation was aborted'), { name: 'AbortError' })
    const source = createDlexaSource({
      executable: 'C:/hub/dlexa.exe',
      run: async () => {
        throw abort
      }
    })

    await expect(source.entry('tilde')).rejects.toMatchObject({ name: 'AbortError' })
  })
})
