import { describe, expect, it } from 'vitest'
import type { SpecialistSource } from '../../ports/research'
import { createResearchTools } from './index'

/** A specialist source answering nothing unless a test says otherwise. */
function fakeSource(overrides: Partial<SpecialistSource> = {}): SpecialistSource {
  return {
    search: async () => ({ outcome: 'not_found' }),
    entry: async () => ({ outcome: 'not_found' }),
    ...overrides
  }
}

/** The two tools over a fake source. */
function toolsOver(source: SpecialistSource) {
  const [search, entry] = createResearchTools(source)
  if (!search || !entry) throw new Error('Expected the search and entry tools.')
  return { search, entry }
}

describe('specialist research tools', () => {
  it('offers search and read-entry tools whose input trims the query and refuses a blank one', () => {
    const tools = createResearchTools(fakeSource())

    expect(tools.map((tool) => tool.name)).toEqual(['search_rae', 'read_rae_entry'])
    expect(tools[0]?.input.parse({ query: '  tilde  ' })).toEqual({ query: 'tilde' })
    expect(tools[0]?.input.safeParse({ query: '  ' }).success).toBe(false)
    expect(tools[1]?.description).toContain('Diccionario panhispánico de dudas')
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
        { number: 1, title: 'Uno', url: 'https://www.rae.es/dpd/uno', kind: 'specialist' },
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
        { number: 1, title: 'Uno', url: 'https://www.rae.es/dpd/uno', kind: 'specialist' },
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
})
