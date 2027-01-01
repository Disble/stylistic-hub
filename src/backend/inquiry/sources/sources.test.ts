import { describe, expect, it } from 'vitest'
import type { LlmTool } from '../../ports/llm'
import type { SpecialistSource, WebSearchSource } from '../../ports/research'
import { createResearchTools } from './index'
import { RAE_QUERY_MAX_LENGTH, WEB_QUERY_MAX_LENGTH } from './sources.constants'

/** A specialist source answering nothing unless a test says otherwise. */
function fakeSource(overrides: Partial<SpecialistSource> = {}): SpecialistSource {
  return {
    search: async () => ({ outcome: 'not_found' }),
    entry: async () => ({ outcome: 'not_found' }),
    ...overrides
  }
}

/** The two specialist tools over a fake source. */
function toolsOver(source: SpecialistSource) {
  const [search, entry] = createResearchTools(source)
  if (!search || !entry) throw new Error('Expected the search and entry tools.')
  return { search, entry }
}

/** One tool of a question's list by name. */
function toolNamed(tools: readonly LlmTool[], name: string): LlmTool {
  const tool = tools.find((candidate) => candidate.name === name)
  if (!tool) throw new Error(`Expected the ${name} tool.`)
  return tool
}

/** The five RAE sections the read-entry tool can open. */
const RAE_SECTIONS = ['dpd', 'gtg', 'espanol-al-dia', 'duda-linguistica', 'noticia'] as const

/** The next_command values of a recorded dlexa search covering the five RAE sections and a search fallback. */
const RECORDED_SEARCH_NEXT_LOOKUPS = [
  'dlexa dpd tilde',
  'dlexa gtg sujeto-tácito',
  'dlexa espanol-al-dia tilde-en-las-mayusculas',
  'dlexa duda-linguistica cuando-se-escriben-con-tilde-los-adverbios-en-mente',
  'dlexa noticia preguntas-frecuentes-tilde-en-las-mayusculas',
  'dlexa search tilde'
] as const

describe('specialist research tools', () => {
  it('offers search and read-entry tools whose input trims the query and refuses a blank one', () => {
    const tools = createResearchTools(fakeSource())

    expect(tools.map((tool) => tool.name)).toEqual(['search_rae', 'read_rae_entry'])
    expect(tools[0]?.input.parse({ query: '  tilde  ' })).toEqual({ query: 'tilde' })
    expect(tools[0]?.input.safeParse({ query: '  ' }).success).toBe(false)
    for (const tool of tools) {
      expect(tool.input.safeParse({ query: 'x'.repeat(RAE_QUERY_MAX_LENGTH) }).success).toBe(true)
      expect(tool.input.safeParse({ query: 'x'.repeat(RAE_QUERY_MAX_LENGTH + 1) }).success).toBe(false)
    }
    expect(tools[1]?.description).toContain('Diccionario panhispánico de dudas')
  })

  it('accepts an optional RAE section and rejects unknown ones', () => {
    const { entry } = toolsOver(fakeSource())

    expect(entry.input.parse({ query: '  tilde  ' })).toEqual({ query: 'tilde' })
    for (const section of RAE_SECTIONS) {
      expect(entry.input.parse({ query: 'tilde', section })).toEqual({ query: 'tilde', section })
    }
    expect(entry.input.safeParse({ query: 'tilde', section: 'search' }).success).toBe(false)
    expect(entry.input.safeParse({ query: 'tilde', section: 'desconocida' }).success).toBe(false)
  })

  it('opens every section a recorded dlexa search suggests, apart from search', () => {
    const { entry } = toolsOver(fakeSource())
    const opened: string[] = []

    for (const nextLookup of RECORDED_SEARCH_NEXT_LOOKUPS) {
      const [, command, query] = nextLookup.split(' ')
      if (command === 'search') continue
      expect(entry.input.parse({ query, section: command })).toEqual({
        query,
        section: command
      })
      opened.push(command as string)
    }

    expect(new Set(opened)).toEqual(new Set(RAE_SECTIONS))
  })

  it('explains each RAE section and how to follow a nextLookup in the tool descriptions', () => {
    const { search, entry } = toolsOver(fakeSource())

    expect(search.description).toContain('search_rae')
    expect(search.description).toContain('nextLookup')
    expect(search.description).toContain('dlexa search')
    const description = entry.description
    expect(description).toContain('Diccionario panhispánico de dudas')
    expect(description).toContain('dudas de uso')
    expect(description).toContain('Glosario de términos gramaticales')
    expect(description).toContain('definiciones de términos gramaticales')
    expect(description).toContain('Español al día')
    expect(description).toContain('Duda lingüística')
    expect(description).toContain('Noticia')
    expect(description).toContain('slug')
    expect(description).toContain('nextLookup: "dlexa gtg sujeto-tácito"')
    expect(description).toContain('section: "gtg"')
    expect(description).toContain('query: "sujeto-tácito"')
    expect(description).toContain('search_rae')
    expect(description).not.toMatch(/\b(usá|elegí|abrí|buscá|volvé|adiviná|seguí|podés)\b/i)
  })

  it('passes section and signal to the source and returns a GTG entry titled and numbered', async () => {
    const seen: (string | AbortSignal | undefined)[] = []
    const source = fakeSource({
      entry: async (term, signal, section) => {
        seen.push(term, signal, section)
        return {
          outcome: 'found',
          entries: [
            {
              title: 'sujeto tácito (Glosario de términos gramaticales)',
              url: 'https://www.rae.es/gtg/sujeto-t%C3%A1cito',
              text: 'El sujeto tácito es un sujeto no expreso.',
              consultedAt: '2027-01-01'
            }
          ]
        }
      }
    })
    const { entry } = toolsOver(source)
    const { signal } = new AbortController()

    expect(await entry.run({ query: 'sujeto-tácito', section: 'gtg' }, signal)).toEqual({
      outcome: 'found',
      entries: [
        {
          number: 1,
          title: 'sujeto tácito (Glosario de términos gramaticales)',
          text: 'El sujeto tácito es un sujeto no expreso.',
          consultedAt: '2027-01-01'
        }
      ],
      sources: [
        {
          number: 1,
          title: 'sujeto tácito (Glosario de términos gramaticales)',
          url: 'https://www.rae.es/gtg/sujeto-t%C3%A1cito',
          kind: 'specialist',
          consultedAt: '2027-01-01'
        }
      ]
    })
    expect(seen).toEqual(['sujeto-tácito', signal, 'gtg'])
  })

  it('opens dpd and passes the caller signal when section is omitted', async () => {
    const seen: (string | AbortSignal | undefined)[] = []
    const source = fakeSource({
      entry: async (term, signal, section) => {
        seen.push(term, signal, section)
        return { outcome: 'not_found' }
      }
    })
    const { entry } = toolsOver(source)
    const { signal } = new AbortController()

    expect(await entry.run({ query: 'tilde' }, signal)).toEqual({ outcome: 'not_found' })
    expect(seen).toEqual(['tilde', signal, 'dpd'])
  })

  it('numbers distinct http URLs in order across the turn and keeps only those accepted', async () => {
    const source = fakeSource({
      search: async () => ({
        outcome: 'found',
        hits: [
          {
            title: 'Uno',
            url: 'https://www.rae.es/dpd/uno',
            snippet: 'Resumen',
            // Extra search metadata must not turn a hit into a consulted entry.
            consultedAt: '09/03/2026',
            nextLookup: 'dlexa dpd uno'
          },
          { title: 'Sin URL' },
          { title: 'Malo', url: 'javascript:alert(1)' },
          { title: 'Roto', url: 'not a url' },
          { title: 'Dos', url: 'http://www.rae.es/dpd/dos' }
        ]
      }),
      entry: async () => ({
        outcome: 'found',
        entries: [
          { title: 'Uno', url: 'https://www.rae.es/dpd/uno', text: 'Texto uno' },
          { title: 'Tres', url: 'https://www.rae.es/dpd/tres', text: 'Texto tres', consultedAt: '10/03/2026' }
        ]
      })
    })
    const { search, entry } = toolsOver(source)

    expect(await search.run({ query: 'uno' })).toEqual({
      outcome: 'found',
      results: [
        { number: 1, title: 'Uno', snippet: 'Resumen', nextLookup: 'dlexa dpd uno' },
        { title: 'Sin URL' },
        { title: 'Malo' },
        { title: 'Roto' },
        { number: 2, title: 'Dos' }
      ],
      sources: [
        {
          number: 1,
          title: 'Uno',
          url: 'https://www.rae.es/dpd/uno',
          kind: 'specialist'
        },
        { number: 2, title: 'Dos', url: 'http://www.rae.es/dpd/dos', kind: 'specialist' }
      ]
    })
    expect(await entry.run({ query: 'uno' })).toEqual({
      outcome: 'found',
      entries: [
        { number: 1, title: 'Uno', text: 'Texto uno' },
        { number: 3, title: 'Tres', text: 'Texto tres', consultedAt: '10/03/2026' }
      ],
      sources: [
        {
          number: 1,
          title: 'Uno',
          url: 'https://www.rae.es/dpd/uno',
          kind: 'specialist'
        },
        { number: 2, title: 'Dos', url: 'http://www.rae.es/dpd/dos', kind: 'specialist' },
        {
          number: 3,
          title: 'Tres',
          url: 'https://www.rae.es/dpd/tres',
          kind: 'specialist',
          consultedAt: '10/03/2026'
        }
      ]
    })
  })

  it('returns nothing found as a normal result, keeping the suggested next lookup when present', async () => {
    const withNext = toolsOver(
      fakeSource({
        search: async () => ({ outcome: 'not_found', nextLookup: 'dlexa search zzz' }),
        entry: async () => ({ outcome: 'not_found', nextLookup: 'dlexa dpd bien' })
      })
    )
    const withoutNext = toolsOver(fakeSource())

    expect(await withNext.search.run({ query: 'zzz' })).toEqual({
      outcome: 'not_found',
      nextLookup: 'dlexa search zzz'
    })
    expect(await withNext.entry.run({ query: 'zzz' })).toEqual({
      outcome: 'not_found',
      nextLookup: 'dlexa dpd bien'
    })
    expect(await withoutNext.search.run({ query: 'zzz' })).toEqual({ outcome: 'not_found' })
    expect(await withoutNext.entry.run({ query: 'zzz' })).toEqual({ outcome: 'not_found' })
  })

  it('forwards the caller signal and propagates a source failure', async () => {
    const seen: (AbortSignal | undefined)[] = []
    const failure = new Error('fuente caída')
    const source = fakeSource({
      search: async (_query, signal) => {
        seen.push(signal)
        return { outcome: 'not_found' }
      },
      entry: async () => {
        throw failure
      }
    })
    const { search, entry } = toolsOver(source)
    const { signal } = new AbortController()

    await search.run({ query: 'uno' }, signal)

    expect(seen).toEqual([signal])
    await expect(entry.run({ query: 'uno' })).rejects.toBe(failure)
  })

  it('offers the web tool only with a web source and bounds its query to the named maximum', () => {
    const web: WebSearchSource = { search: async () => ({ outcome: 'not_found' }) }
    const all = createResearchTools(fakeSource(), web)
    const webTool = toolNamed(all, 'search_web')

    expect(all.map((tool) => tool.name)).toEqual(['search_rae', 'read_rae_entry', 'search_web'])
    expect(webTool.description).toContain('Escribe la consulta en español')
    expect(webTool.description).toContain('fuentes concebidas para escribir en español')
    expect(webTool.description).toContain('no manuales en inglés ni sus traducciones')
    expect(webTool.input.parse({ query: '  usos de la coma  ' })).toEqual({
      query: 'usos de la coma'
    })
    expect(webTool.input.safeParse({ query: 'x'.repeat(WEB_QUERY_MAX_LENGTH) }).success).toBe(true)
    expect(webTool.input.safeParse({ query: 'x'.repeat(WEB_QUERY_MAX_LENGTH + 1) }).success).toBe(false)
    expect(webTool.input.safeParse({ query: '   ' }).success).toBe(false)
    expect(createResearchTools(undefined, web).map((tool) => tool.name)).toEqual(['search_web'])
    expect(createResearchTools(fakeSource()).map((tool) => tool.name)).toEqual([
      'search_rae',
      'read_rae_entry'
    ])
    expect(createResearchTools().map((tool) => tool.name)).toEqual([])
  })

  it('shares numbering across specialist and web results and marks web sources as web', async () => {
    const source = fakeSource({
      entry: async () => ({
        outcome: 'found',
        entries: [{ title: 'RAE', url: 'https://www.rae.es/dpd/uno', text: 'Norma' }]
      })
    })
    const web: WebSearchSource = {
      search: async () => ({
        outcome: 'found',
        hits: [
          { title: 'RAE web', url: 'https://www.rae.es/dpd/uno', snippet: 'Repite' },
          { title: 'Otra', url: 'https://example.org/otra', snippet: 'Texto' },
          { title: 'Sin URL' },
          { title: 'Malo', url: 'javascript:alert(1)' }
        ]
      })
    }
    const tools = createResearchTools(source, web)
    const entry = toolNamed(tools, 'read_rae_entry')
    const webSearch = toolNamed(tools, 'search_web')

    await entry.run({ query: 'uno' })

    expect(await webSearch.run({ query: 'coma' })).toEqual({
      outcome: 'found',
      results: [
        { number: 1, title: 'RAE web', snippet: 'Repite' },
        { number: 2, title: 'Otra', snippet: 'Texto' },
        { title: 'Sin URL' },
        { title: 'Malo' }
      ],
      sources: [
        {
          number: 1,
          title: 'RAE',
          url: 'https://www.rae.es/dpd/uno',
          kind: 'specialist'
        },
        { number: 2, title: 'Otra', url: 'https://example.org/otra', kind: 'web' }
      ]
    })
  })

  it('stops contacting the web after three searches per question and leaves RAE lookups unlimited', async () => {
    let webCalls = 0
    const web: WebSearchSource = {
      search: async () => {
        webCalls += 1
        return {
          outcome: 'found',
          hits: [{ title: `Web ${webCalls}`, url: `https://example.org/${webCalls}` }]
        }
      }
    }
    let raeCalls = 0
    const source = fakeSource({
      search: async () => {
        raeCalls += 1
        return { outcome: 'not_found' }
      }
    })
    const tools = createResearchTools(source, web)
    const webTool = toolNamed(tools, 'search_web')
    const raeTool = toolNamed(tools, 'search_rae')

    for (let index = 1; index <= 3; index += 1) {
      expect(await webTool.run({ query: `q${index}` })).toMatchObject({ outcome: 'found' })
    }
    expect(webCalls).toBe(3)
    await expect(webTool.run({ query: 'q4' })).rejects.toThrow(
      'Se alcanzó el límite de búsquedas web de esta pregunta. Responde con lo que ya tienes.'
    )
    expect(webCalls).toBe(3)

    for (let index = 1; index <= 4; index += 1) {
      await raeTool.run({ query: `r${index}` })
    }
    expect(raeCalls).toBe(4)

    const nextQuestion = toolNamed(createResearchTools(source, web), 'search_web')
    expect(await nextQuestion.run({ query: 'q5' })).toMatchObject({ outcome: 'found' })
    expect(webCalls).toBe(4)
  })

  it('keeps web emptiness normal and forwards the signal and failure of a web source', async () => {
    const seen: (AbortSignal | undefined)[] = []
    const failure = new Error('exa caída')
    const web = toolNamed(
      createResearchTools(fakeSource(), {
        search: async (_query, signal) => {
          seen.push(signal)
          return { outcome: 'not_found' }
        }
      }),
      'search_web'
    )
    const { signal } = new AbortController()

    expect(await web.run({ query: 'zzz' }, signal)).toEqual({ outcome: 'not_found' })
    expect(seen).toEqual([signal])
    const failing = toolNamed(
      createResearchTools(fakeSource(), {
        search: async () => {
          throw failure
        }
      }),
      'search_web'
    )
    await expect(failing.run({ query: 'zzz' })).rejects.toBe(failure)
  })

  it('keeps excerpts out of the tool output the model reads', async () => {
    const long = `${'palabra '.repeat(40)}final`
    const source = fakeSource({
      search: async () => ({
        outcome: 'found',
        hits: [{ title: 'Largo', url: 'https://www.rae.es/dpd/largo', snippet: long }]
      }),
      entry: async () => ({
        outcome: 'found',
        entries: [{ title: 'Largo', url: 'https://www.rae.es/dpd/largo', text: long }]
      })
    })
    const { search, entry } = toolsOver(source)

    expect(JSON.stringify(await search.run({ query: 'largo' }))).not.toContain('excerpt')
    expect(JSON.stringify(await entry.run({ query: 'largo' }))).not.toContain('excerpt')
  })
})
