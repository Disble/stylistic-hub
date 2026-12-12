import { describe, expect, it } from 'vitest'
import { CHUNK, DOC, useApiV1 } from './__tests__/harness'

describe('API v1 profiles', { timeout: 30_000 }, () => {
  const setup = useApiV1()

  /** Another document id. */
  const OTHER = '7a8b9c0d-1e2f-4a3b-8c4d-5e6f7a8b9c0d'

  it('lists every document with its title, genre and profile', async () => {
    const { send, documents } = await setup()
    documents.resolve({ documentKey: DOC, genre: 'narrativa-literaria', title: 'La casa del río' })
    documents.resolve({ documentKey: OTHER })

    const response = await send('GET', '/documents')

    expect(response.status).toBe(200)
    const { documents: listed } = (await response.json()) as { documents: unknown[] }
    expect(listed).toHaveLength(2)
    expect(listed).toContainEqual({
      id: DOC,
      title: 'La casa del río',
      genre: 'narrativa-literaria',
      profile: { markdown: expect.stringContaining('PATRONES VIVOS'), updatedAt: null }
    })
    expect(listed).toContainEqual(expect.objectContaining({ id: OTHER, title: null, genre: 'general' }))
  })

  it('keeps the title an analysis request names', async () => {
    const { send } = await setup()

    const started = await send('POST', `/documents/${DOC}/analyses`, {
      genre: 'general',
      title: 'La casa del río',
      chunks: [CHUNK]
    })

    expect(started.status).toBe(202)
    expect(await (await send('GET', `/documents/${DOC}`)).json()).toMatchObject({ title: 'La casa del río' })
  })

  it('keeps a title set in the hub over the Word name, until it is cleared', async () => {
    const { send, documents } = await setup()
    documents.resolve({ documentKey: DOC, title: 'Nombre en Word' })

    const renamed = await send('PUT', `/documents/${DOC}/title`, { title: 'Mi novela' })
    documents.resolve({ documentKey: DOC, title: 'Otro nombre en Word' })

    expect(renamed.status).toBe(200)
    expect(await renamed.json()).toMatchObject({ id: DOC, title: 'Mi novela' })
    expect(await (await send('GET', `/documents/${DOC}`)).json()).toMatchObject({ title: 'Mi novela' })
    const cleared = await send('PUT', `/documents/${DOC}/title`, { title: null })
    expect(await cleared.json()).toMatchObject({ title: 'Otro nombre en Word' })
  })

  it('saves a profile edited from the version it was loaded at', async () => {
    const { send, documents } = await setup()
    documents.resolve({ documentKey: DOC })

    const saved = await send('PUT', `/documents/${DOC}/profile`, {
      markdown: '# Mi perfil',
      expectedUpdatedAt: null
    })

    expect(saved.status).toBe(200)
    const body = (await saved.json()) as { profile: { markdown: string; updatedAt: string } }
    expect(body.profile).toEqual({ markdown: '# Mi perfil', updatedAt: expect.stringMatching(/^\d{4}-/) })
    expect(await (await send('GET', `/documents/${DOC}`)).json()).toMatchObject({ profile: body.profile })
  })

  it('refuses a save made over a profile that changed since it was loaded', async () => {
    const { send, documents } = await setup()
    documents.resolve({ documentKey: DOC })
    documents.updateStyleProfile(DOC, '# Perfil del análisis')

    const response = await send('PUT', `/documents/${DOC}/profile`, {
      markdown: '# Mi perfil',
      expectedUpdatedAt: null
    })

    expect(response.status).toBe(409)
    expect(await response.json()).toMatchObject({ code: 'conflict' })
    expect(documents.get(DOC)?.profileMarkdown).toBe('# Perfil del análisis')
  })

  it('answers a save or rename of an unknown document with a not_found problem', async () => {
    const { send } = await setup()

    const saved = await send('PUT', `/documents/${DOC}/profile`, { markdown: '# x', expectedUpdatedAt: null })
    const renamed = await send('PUT', `/documents/${DOC}/title`, { title: 'x' })

    expect(saved.status).toBe(404)
    expect(await saved.json()).toMatchObject({ code: 'not_found' })
    expect(renamed.status).toBe(404)
    expect(await renamed.json()).toMatchObject({ code: 'not_found' })
  })

  it('refuses a save or rename that does not match the API, and changes nothing', async () => {
    const { send, documents } = await setup()
    documents.resolve({ documentKey: DOC, title: 'Nombre en Word' })

    const extra = await send('PUT', `/documents/${DOC}/profile`, {
      markdown: '# x',
      expectedUpdatedAt: null,
      colour: 'red'
    })
    const noVersion = await send('PUT', `/documents/${DOC}/profile`, { markdown: '# x' })
    const blank = await send('PUT', `/documents/${DOC}/title`, { title: '   ' })

    for (const response of [extra, noVersion, blank]) {
      expect(response.status).toBe(400)
      expect(await response.json()).toMatchObject({ code: 'validation_failed' })
    }
    expect(documents.get(DOC)?.profileMarkdown).toContain('PATRONES VIVOS')
    expect(documents.get(DOC)?.title).toBe('Nombre en Word')
  })

  it('refuses an analysis request whose title is blank', async () => {
    const { send } = await setup()

    const response = await send('POST', `/documents/${DOC}/analyses`, {
      genre: 'general',
      title: '',
      chunks: [CHUNK]
    })

    expect(response.status).toBe(400)
  })

  it('answers conflict to a save made while an analysis update is in flight, and keeps the analysis text', async () => {
    const { send, documents, profile } = await setup()
    documents.resolve({ documentKey: DOC })
    documents.updateStyleProfile(DOC, '# Perfil')
    const loaded = documents.get(DOC)?.profileUpdatedAt
    const update = profile.update(DOC, async (current) => {
      await new Promise((resolve) => setTimeout(resolve, 100))
      return `${current}\n- regla del análisis`
    })

    const response = await send('PUT', `/documents/${DOC}/profile`, {
      markdown: '# Mi edición',
      expectedUpdatedAt: loaded
    })
    await update

    expect(response.status).toBe(409)
    expect(await response.json()).toMatchObject({ code: 'conflict' })
    expect(documents.get(DOC)?.profileMarkdown).toBe('# Perfil\n- regla del análisis')
  })

  it('saves one of two concurrent saves from the same version and answers conflict to the other', async () => {
    const { send, documents } = await setup()
    documents.resolve({ documentKey: DOC })
    documents.updateStyleProfile(DOC, '# Perfil')
    const loaded = documents.get(DOC)?.profileUpdatedAt

    const [first, second] = await Promise.all(
      ['A', 'B'].map((markdown) =>
        send('PUT', `/documents/${DOC}/profile`, { markdown, expectedUpdatedAt: loaded })
      )
    )

    expect([first?.status, second?.status].sort()).toEqual([200, 409])
    const winner = first?.status === 200 ? 'A' : 'B'
    expect(documents.get(DOC)?.profileMarkdown).toBe(winner)
  })
})
