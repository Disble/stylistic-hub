import { afterEach, describe, expect, it } from 'vitest'
import type { ProfileDocument } from '../../shared/bridge'
import { createProfilesApi } from './profiles-api'
import { startFixtureServer, type Answer, type FixtureServer, type SeenRequest } from './__tests__/hub-server'

/** Servers of the current test, all closed afterwards. */
let open: FixtureServer[] = []

afterEach(async () => {
  await Promise.all(open.map((server) => server.close()))
  open = []
})

/** A document as the API answers it. */
const DOC: ProfileDocument = {
  id: 'doc 1',
  title: 'Mi ensayo',
  genre: 'ensayo-academico',
  profile: { markdown: '# Perfil', updatedAt: '2026-12-11T10:00:00.000Z' }
}

/** Starts a fixture server and the profiles API pointed at it. */
async function setup(answer: (request: SeenRequest) => Answer) {
  const server = await startFixtureServer(answer)
  open.push(server)
  return { api: createProfilesApi(server.connection), seen: server.seen }
}

/** A problem answer as the API sends it. */
function problem(status: number, code: string, detail: string): Answer {
  return { status, body: { type: `urn:stylistic:problem:${code}`, title: code, status, detail, code } }
}

describe('profiles api', () => {
  it('lists the documents', async () => {
    const { api, seen } = await setup(() => ({ status: 200, body: { documents: [DOC] } }))

    await expect(api.list()).resolves.toEqual([DOC])

    expect(seen.map((r) => [r.method, r.url])).toEqual([['GET', '/api/v1/documents']])
  })

  it('gets one document, escaping its id', async () => {
    const { api, seen } = await setup(() => ({ status: 200, body: DOC }))

    await expect(api.get('doc 1')).resolves.toEqual(DOC)

    expect(seen[0]?.url).toBe('/api/v1/documents/doc%201')
  })

  it('rejects a missing document with the API detail', async () => {
    const { api } = await setup(() => problem(404, 'not_found', 'That document does not exist.'))

    await expect(api.get('x')).rejects.toThrow('That document does not exist.')
  })

  it('saves a profile with the version it was loaded at', async () => {
    const { api, seen } = await setup(() => ({ status: 200, body: DOC }))

    const result = await api.save('doc 1', '# Nuevo', '2026-12-11T10:00:00.000Z')

    expect(result).toEqual({ status: 'saved', document: DOC })
    expect(seen).toHaveLength(1)
    expect(seen[0]).toMatchObject({ method: 'PUT', url: '/api/v1/documents/doc%201/profile' })
    expect(JSON.parse(seen[0]?.body ?? '')).toEqual({
      markdown: '# Nuevo',
      expectedUpdatedAt: '2026-12-11T10:00:00.000Z'
    })
  })

  it('answers a conflict with the current document, writing nothing', async () => {
    const current = {
      ...DOC,
      profile: { markdown: '# De un análisis', updatedAt: '2026-12-11T11:00:00.000Z' }
    }
    const { api, seen } = await setup((request) =>
      request.method === 'PUT'
        ? problem(409, 'conflict', 'The profile changed.')
        : { status: 200, body: current }
    )

    const result = await api.save('doc 1', '# Nuevo', null)

    expect(result).toEqual({ status: 'conflict', current })
    expect(seen.map((r) => [r.method, r.url])).toEqual([
      ['PUT', '/api/v1/documents/doc%201/profile'],
      ['GET', '/api/v1/documents/doc%201']
    ])
  })

  it('rejects a save on a missing document', async () => {
    const { api } = await setup(() => problem(404, 'not_found', 'No such document.'))

    await expect(api.save('x', '#', null)).rejects.toThrow('No such document.')
  })

  it('rejects a 409 that is not a conflict instead of reading it as one', async () => {
    const { api, seen } = await setup(() => problem(409, 'no_model', 'Choose a model first.'))

    await expect(api.save('x', '#', null)).rejects.toThrow('Choose a model first.')

    expect(seen).toHaveLength(1)
  })

  it('renames a document, and clears the title with null', async () => {
    const { api, seen } = await setup(() => ({ status: 200, body: { ...DOC, title: null } }))

    await expect(api.rename('doc 1', null)).resolves.toMatchObject({ title: null })

    expect(seen[0]).toMatchObject({ method: 'PUT', url: '/api/v1/documents/doc%201/title' })
    expect(JSON.parse(seen[0]?.body ?? '')).toEqual({ title: null })
  })

  it('proposes a revision without saving anything', async () => {
    const proposal = { markdown: '# Revisado', summary: 'Quité una regla.' }
    const { api, seen } = await setup(() => ({ status: 200, body: proposal }))

    await expect(api.propose('doc 1', '# Perfil', 'quita lo repetido')).resolves.toEqual(proposal)

    expect(seen).toHaveLength(1)
    expect(seen[0]).toMatchObject({ method: 'POST', url: '/api/v1/documents/doc%201/profile/proposal' })
    expect(JSON.parse(seen[0]?.body ?? '')).toEqual({ markdown: '# Perfil', request: 'quita lo repetido' })
  })

  it('rejects a proposal when no model is chosen, with the detail', async () => {
    const { api } = await setup(() => problem(409, 'no_model', 'No AI model is chosen.'))

    await expect(api.propose('doc 1', '#', 'x')).rejects.toThrow('No AI model is chosen.')
  })

  it('rejects an answer that is not a problem with its status', async () => {
    const { api } = await setup(() => ({ status: 502, body: 'bad gateway' }))

    await expect(api.list()).rejects.toThrow('The hub server answered 502.')
  })

  it('rejects with a plain sentence when the server is down', async () => {
    const server = await startFixtureServer(() => ({ status: 200 }))
    open.push(server)
    await server.stop()

    await expect(createProfilesApi(server.connection).list()).rejects.toThrow(
      /^The hub server could not be reached \(.*ECONNREFUSED.*\)\.$/
    )
  })
})
