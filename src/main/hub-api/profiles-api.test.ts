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

    // This server does not say it streams, so after asking what it can do the plain proposal is used.
    expect(seen.map((r) => [r.method, r.url])).toEqual([
      ['GET', '/api/v1/profile/proposal/capabilities'],
      ['POST', '/api/v1/documents/doc%201/profile/proposal']
    ])
    expect(JSON.parse(seen[1]?.body ?? '')).toEqual({ markdown: '# Perfil', request: 'quita lo repetido' })
  })

  describe('a proposal over a server that streams', () => {
    /** A server that streams `pieces` for the proposal and says so when asked what it can do. */
    function streaming(pieces: (string | Buffer)[], status = 200) {
      return setup((request) =>
        request.url?.endsWith('/capabilities')
          ? { status: 200, body: { stream: true } }
          : { status, stream: pieces }
      )
    }
    /** One frame of the event stream. */
    const frame = (event: string, data: unknown) => `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`
    const RESULT = { markdown: '# Revisado', summary: 'Quité una regla.' }

    it('reports each stage and thought as it arrives, then resolves the proposal', async () => {
      const { api, seen } = await streaming([
        frame('stage', { stage: 'reading' }),
        frame('stage', { stage: 'waiting' }),
        frame('stage', { stage: 'thinking' }),
        frame('thinking', { text: 'Veamos' }),
        frame('stage', { stage: 'writing' }),
        frame('stage', { stage: 'checking' }),
        frame('result', RESULT)
      ])
      const heard: unknown[] = []

      const proposal = await api.propose('doc 1', '# Perfil', 'quita lo repetido', {
        onProgress: (progress) => heard.push(progress)
      })

      expect(proposal).toEqual(RESULT)
      expect(heard).toEqual([
        { type: 'stage', stage: 'reading' },
        { type: 'stage', stage: 'waiting' },
        { type: 'stage', stage: 'thinking' },
        { type: 'thinking', text: 'Veamos' },
        { type: 'stage', stage: 'writing' },
        { type: 'stage', stage: 'checking' }
      ])
      expect(seen[1]).toMatchObject({
        method: 'POST',
        url: '/api/v1/documents/doc%201/profile/proposal/stream'
      })
      expect(JSON.parse(seen[1]?.body ?? '')).toEqual({ markdown: '# Perfil', request: 'quita lo repetido' })
    })

    it('reads a frame that arrives cut in two, even between the bytes of one character', async () => {
      const bytes = Buffer.from(frame('thinking', { text: 'señor ñandú' }))
      const inside = bytes.indexOf(Buffer.from('ñ')) + 1
      const { api } = await streaming([
        bytes.subarray(0, inside),
        Buffer.concat([bytes.subarray(inside), Buffer.from(frame('result', RESULT))])
      ])
      const heard: unknown[] = []

      await api.propose('doc 1', '#', 'x', { onProgress: (progress) => heard.push(progress) })

      expect(heard).toEqual([{ type: 'thinking', text: 'señor ñandú' }])
    })

    it('skips a frame it does not know and one that is not valid, so a newer server may add events', async () => {
      const { api } = await streaming([
        frame('tool', { name: 'edit' }),
        frame('stage', { stage: 'dreaming' }),
        'event: thinking\ndata: not json\n\n',
        frame('stage', { stage: 'writing' }),
        frame('result', RESULT)
      ])
      const heard: unknown[] = []

      await expect(api.propose('doc 1', '#', 'x', { onProgress: (p) => heard.push(p) })).resolves.toEqual(
        RESULT
      )

      expect(heard).toEqual([{ type: 'stage', stage: 'writing' }])
    })

    it('rejects with the detail of a problem the stream ends with', async () => {
      const { api } = await streaming([
        frame('stage', { stage: 'waiting' }),
        frame('problem', { code: 'internal_error', detail: 'The model request failed: 529' })
      ])

      await expect(api.propose('doc 1', '#', 'x')).rejects.toThrow('The model request failed: 529')
    })

    it('rejects a stream that ends without a result', async () => {
      const { api } = await streaming([frame('stage', { stage: 'waiting' })])

      await expect(api.propose('doc 1', '#', 'x')).rejects.toThrow(/ended the answer without a result/)
    })

    it('rejects a refusal before the stream with the API detail', async () => {
      const { api } = await setup((request) =>
        request.url?.endsWith('/capabilities')
          ? { status: 200, body: { stream: true } }
          : problem(409, 'no_model', 'No AI model is chosen.')
      )

      await expect(api.propose('doc 1', '#', 'x')).rejects.toThrow('No AI model is chosen.')
    })
  })

  describe('canceling a proposal', () => {
    const CAPABILITIES = '/api/v1/profile/proposal/capabilities'
    const RESULT = { markdown: '# Revisado', summary: 'Quité una regla.' }
    const frame = (event: string, data: unknown) => `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`

    it('stops the streamed proposal with that id and leaves another one running', async () => {
      const { api } = await setup((request) =>
        request.url === CAPABILITIES
          ? { status: 200, body: { stream: true } }
          : {
              status: 200,
              stream: [frame('stage', { stage: 'waiting' }), frame('result', RESULT)],
              streamGapMs: 300
            }
      )
      let started: () => void = () => undefined
      const running = new Promise<void>((resolve) => (started = resolve))
      const canceled = api.propose('doc 1', '#', 'typo', { requestId: 'r1', onProgress: () => started() })
      const other = api.propose('doc 1', '#', 'x', { requestId: 'r2' })
      const settled = expect(canceled).rejects.toThrow(/^The request was canceled\.$/)
      await running

      await expect(api.cancelProposal('r1')).resolves.toBeUndefined()

      await settled
      await expect(other).resolves.toEqual(RESULT)
    })

    it('stops a proposal canceled at once, before it is ever sent', async () => {
      const { api, seen } = await setup(() => ({ status: 200, body: { stream: true }, delayMs: 100 }))
      const settled = expect(api.propose('doc 1', '#', 'typo', { requestId: 'r1' })).rejects.toThrow(
        'The request was canceled.'
      )

      await api.cancelProposal('r1')

      await settled
      expect(seen.some((request) => request.method === 'POST')).toBe(false)
    })

    it('stops the plain proposal of an older server', async () => {
      const { api } = await setup((request) =>
        request.url === CAPABILITIES
          ? problem(404, 'not_found', 'No route.')
          : { status: 200, body: RESULT, delayMs: 400 }
      )

      await expect(
        api.propose('doc 1', '#', 'typo', {
          requestId: 'r1',
          onProgress: () => setTimeout(() => void api.cancelProposal('r1'), 100)
        })
      ).rejects.toThrow('The request was canceled.')
    })

    it('does nothing for a proposal that already ended', async () => {
      const { api } = await setup(() => ({ status: 200, body: RESULT }))
      await api.propose('doc 1', '#', 'x', { requestId: 'r1' })

      await expect(api.cancelProposal('r1')).resolves.toBeUndefined()
    })
  })

  describe('images', () => {
    const PNG = { mimeType: 'image/png', data: 'iVBORw0KGgo=' }
    const RESULT = { markdown: '# Revisado', summary: 'Quité una regla.' }
    const frame = (event: string, data: unknown) => `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`

    it('sends the pictures with the request to a server that streams and reads images', async () => {
      const { api, seen } = await setup((request) =>
        request.url?.endsWith('/capabilities')
          ? { status: 200, body: { stream: true, images: true } }
          : { status: 200, stream: [frame('result', RESULT)] }
      )

      await api.propose('doc 1', '# Perfil', 'como esto', { images: [PNG] })

      expect(JSON.parse(seen[1]?.body ?? '')).toEqual({
        markdown: '# Perfil',
        request: 'como esto',
        images: [PNG]
      })
    })

    it('sends no images field when there are no pictures', async () => {
      const { api, seen } = await setup((request) =>
        request.url?.endsWith('/capabilities')
          ? { status: 200, body: { stream: true, images: true } }
          : { status: 200, stream: [frame('result', RESULT)] }
      )

      await api.propose('doc 1', '# Perfil', 'x', { images: [] })

      expect(JSON.parse(seen[1]?.body ?? '')).toEqual({ markdown: '# Perfil', request: 'x' })
    })

    it('says whether the chosen model reads images, and why not, as the server tells it', async () => {
      const reading = await setup(() => ({ status: 200, body: { stream: true, images: true } }))
      const blind = await setup(() => ({
        status: 200,
        body: { stream: true, images: false, imagesReason: 'The chosen model (M) does not read images.' }
      }))

      await expect(reading.api.capabilities()).resolves.toEqual({ images: true })
      await expect(blind.api.capabilities()).resolves.toEqual({
        images: false,
        imagesReason: 'The chosen model (M) does not read images.'
      })
    })

    it('says a server from before the stream cannot take images, and never sends it any', async () => {
      const { api, seen } = await setup(() => problem(404, 'not_found', 'No route.'))

      await expect(api.capabilities()).resolves.toEqual({
        images: false,
        imagesReason: expect.stringContaining('older than this hub')
      })
      await expect(api.propose('doc 1', '#', 'x', { images: [PNG] })).rejects.toThrow('older than this hub')
      expect(seen.some((request) => request.method === 'POST')).toBe(false)
    })

    it('says a server whose answer it cannot read takes no images', async () => {
      const { api } = await setup(() => ({ status: 200, body: { stream: 'yes' } }))

      await expect(api.capabilities()).resolves.toMatchObject({ images: false })
    })
  })

  describe('a proposal over a server from before the stream', () => {
    it('falls back to the plain proposal and reports one working step', async () => {
      const proposal = { markdown: '# Revisado', summary: 'Quité una regla.' }
      const { api, seen } = await setup((request) =>
        request.url?.endsWith('/capabilities')
          ? problem(404, 'not_found', 'No route GET /api/v1/profile/proposal/capabilities.')
          : { status: 200, body: proposal }
      )
      const heard: unknown[] = []

      await expect(
        api.propose('doc 1', '# Perfil', 'x', { onProgress: (progress) => heard.push(progress) })
      ).resolves.toEqual(proposal)

      expect(heard).toEqual([{ type: 'stage', stage: 'working' }])
      expect(seen.map((r) => r.url)).toEqual([
        '/api/v1/profile/proposal/capabilities',
        '/api/v1/documents/doc%201/profile/proposal'
      ])
    })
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
