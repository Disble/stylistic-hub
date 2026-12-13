import { serve } from '@hono/node-server'
import { connect } from 'node:net'
import type { AddressInfo } from 'node:net'
import { describe, expect, it } from 'vitest'
import { Problem } from '../../../analysis/errors'
import { DOC, useApiV1 } from './__tests__/harness'

/** The streamed route under test. */
const STREAM = `/documents/${DOC}/profile/proposal/stream`
/** The plain proposal route beside it. */
const PLAIN = `/documents/${DOC}/profile/proposal`
/** A request both routes accept. */
const BODY = { markdown: '# Lo que el editor tiene abierto', request: 'Añade que uso voseo' }

/** One server-sent event: its name and the JSON of its data. */
interface Frame {
  event: string
  data: unknown
}

/** The frames of a finished event stream, in order. */
async function framesOf(response: Response): Promise<Frame[]> {
  const text = await response.text()
  return text
    .split('\n\n')
    .filter((block) => block.trim() !== '')
    .map((block) => {
      const lines = block.split('\n')
      const field = (name: string) =>
        lines
          .find((line) => line.startsWith(`${name}:`))
          ?.slice(name.length + 1)
          .trim() ?? ''
      return { event: field('event'), data: JSON.parse(field('data')) as unknown }
    })
}

describe('API v1 streamed profile proposal', { timeout: 30_000 }, () => {
  const setup = useApiV1()

  it('reports the stages the model really reached, then the revised profile', async () => {
    const { send, documents } = await setup({
      progress: [
        { type: 'thinking-start' },
        { type: 'thinking-delta', text: 'Voseo: ' },
        { type: 'thinking-delta', text: 'vos tenés.' },
        { type: 'writing' },
        { type: 'checking' }
      ]
    })
    documents.resolve({ documentKey: DOC })

    const response = await send('POST', STREAM, BODY)

    expect(response.status).toBe(200)
    expect(response.headers.get('content-type')).toContain('text/event-stream')
    expect(await framesOf(response)).toEqual([
      { event: 'stage', data: { stage: 'reading' } },
      { event: 'stage', data: { stage: 'waiting' } },
      { event: 'stage', data: { stage: 'thinking' } },
      { event: 'thinking', data: { text: 'Voseo: ' } },
      { event: 'thinking', data: { text: 'vos tenés.' } },
      { event: 'stage', data: { stage: 'writing' } },
      { event: 'stage', data: { stage: 'checking' } },
      { event: 'result', data: { markdown: '# Perfil actualizado', summary: 'Añadido un patrón.' } }
    ])
  })

  it('sends no thinking stage for a model that sends no thinking events', async () => {
    const { send, documents } = await setup({ progress: [{ type: 'writing' }, { type: 'checking' }] })
    documents.resolve({ documentKey: DOC })

    const frames = await framesOf(await send('POST', STREAM, BODY))

    expect(frames.map((frame) => frame.event)).toEqual(['stage', 'stage', 'stage', 'stage', 'result'])
    expect(frames.map((frame) => frame.data)).not.toContainEqual({ stage: 'thinking' })
  })

  it('asks the model what the plain proposal asks it and stores nothing', async () => {
    const { send, documents, calls, documentRows } = await setup()
    documents.resolve({ documentKey: DOC })
    const before = documentRows()

    await (await send('POST', STREAM, BODY)).text()

    expect(calls).toHaveLength(1)
    expect(calls[0]?.prompt).toContain('Añade que uso voseo')
    expect(calls[0]).toMatchObject({ temperature: 0 })
    expect(documentRows()).toEqual(before)
  })

  it('ends a failed model call with a problem event naming the cause', async () => {
    const { send, documents } = await setup({ fail: 'voseo' })
    documents.resolve({ documentKey: DOC })

    const frames = await framesOf(await send('POST', STREAM, BODY))

    expect(frames.at(-1)).toEqual({
      event: 'problem',
      data: { code: 'internal_error', detail: expect.stringContaining('MissingSessionID') }
    })
    expect(frames.map((frame) => frame.event)).not.toContain('result')
  })

  it('keeps the code of a domain problem that ends the proposal after the stream opened', async () => {
    const { send, documents } = await setup({ throws: new Problem('no_model', 'The model went away.') })
    documents.resolve({ documentKey: DOC })

    const frames = await framesOf(await send('POST', STREAM, BODY))

    expect(frames.at(-1)).toEqual({
      event: 'problem',
      data: { code: 'no_model', detail: 'The model went away.' }
    })
  })

  it('answers an unknown document with a not_found problem before any stream, asking the model nothing', async () => {
    const { send, calls } = await setup()

    const response = await send('POST', STREAM, BODY)

    expect(response.status).toBe(404)
    expect(response.headers.get('content-type')).toContain('application/problem+json')
    expect(await response.json()).toMatchObject({ code: 'not_found' })
    expect(calls).toHaveLength(0)
  })

  it('answers the no_model problem before any stream when no model is chosen', async () => {
    const { send, documents, calls } = await setup({ model: null })
    documents.resolve({ documentKey: DOC })

    const response = await send('POST', STREAM, BODY)

    expect(response.status).toBe(409)
    expect(await response.json()).toMatchObject({ code: 'no_model' })
    expect(calls).toHaveLength(0)
  })

  it('refuses a body the plain proposal refuses, asking the model nothing', async () => {
    const { send, documents, calls } = await setup()
    documents.resolve({ documentKey: DOC })

    const response = await send('POST', STREAM, { ...BODY, colour: 'red' })

    expect(response.status).toBe(400)
    expect(await response.json()).toMatchObject({ code: 'validation_failed' })
    expect(calls).toHaveLength(0)
  })

  it('abandons the model call when the client closes the stream', async () => {
    const { send, documents, aborted } = await setup({ hang: true })
    documents.resolve({ documentKey: DOC })

    const response = await send('POST', STREAM, BODY)
    const reader = response.body!.getReader()
    await reader.read()
    await reader.cancel()

    await expect.poll(() => aborted.length).toBe(1)
  })

  it('abandons the model call within a second when the client socket is destroyed mid-stream', async () => {
    const { api, documents, aborted } = await setup({ hang: true })
    documents.resolve({ documentKey: DOC })
    // A real socket, not a fetch response: the connection dies as a closed window's would, with no goodbye.
    const server = serve({ fetch: api.fetch, port: 0, hostname: '127.0.0.1' })
    await new Promise<void>((resolve) => server.once('listening', resolve))
    const { port } = server.address() as AddressInfo
    const socket = connect(port, '127.0.0.1')
    try {
      const body = JSON.stringify(BODY)
      socket.write(
        `POST ${STREAM} HTTP/1.1\r\nhost: 127.0.0.1\r\ncontent-type: application/json\r\n` +
          `content-length: ${Buffer.byteLength(body)}\r\n\r\n${body}`
      )
      // The first stage frame proves the stream is open and the model call has started.
      await new Promise<void>((resolve) =>
        socket.on('data', (chunk) => chunk.toString().includes('event: stage') && resolve())
      )
      expect(aborted).toHaveLength(0)

      socket.destroy()

      await expect.poll(() => aborted.length, { timeout: 1000, interval: 20 }).toBe(1)
    } finally {
      socket.destroy()
      server.close()
    }
  })

  it('leaves the plain proposal as it was: one JSON answer, no events', async () => {
    const { send, documents } = await setup({ progress: [{ type: 'writing' }] })
    documents.resolve({ documentKey: DOC })

    const response = await send('POST', PLAIN, BODY)

    expect(response.status).toBe(200)
    expect(response.headers.get('content-type')).toContain('application/json')
    expect(await response.json()).toEqual({ markdown: '# Perfil actualizado', summary: 'Añadido un patrón.' })
  })

  it('tells a hub that this server streams its proposals and the chosen model reads images', async () => {
    const { send } = await setup()

    const response = await send('GET', '/profile/proposal/capabilities')

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ stream: true, images: true })
  })

  describe('with images', () => {
    it('says the user attached one image, in the singular, when there is one', async () => {
      const { send, documents, calls } = await setup()
      documents.resolve({ documentKey: DOC })

      await (
        await send('POST', STREAM, { ...BODY, images: [{ mimeType: 'image/png', data: 'iVBORw0KGgo=' }] })
      ).text()

      expect(calls[0]?.prompt).toContain('The user attached one image to this request')
    })

    /** A one-pixel PNG, as the window sends it: base64 with its type. */
    const PNG = {
      mimeType: 'image/png',
      data: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/iZk9HQAAAABJRU5ErkJggg=='
    }

    it('gives the pictures to the model with the prompt, and says the user attached them', async () => {
      const { send, documents, calls } = await setup()
      documents.resolve({ documentKey: DOC })

      const response = await send('POST', STREAM, {
        ...BODY,
        images: [PNG, { ...PNG, mimeType: 'image/jpeg' }]
      })
      await response.text()

      expect(calls[0]?.images).toEqual([PNG, { ...PNG, mimeType: 'image/jpeg' }])
      expect(calls[0]?.prompt).toContain('Añade que uso voseo')
      expect(calls[0]?.prompt).toContain('The user attached 2 images to this request')
    })

    it('sends no images to the model when the request carries none', async () => {
      const { send, documents, calls } = await setup()
      documents.resolve({ documentKey: DOC })

      await (await send('POST', STREAM, BODY)).text()

      expect(calls[0]).not.toHaveProperty('images')
      expect(calls[0]?.prompt).not.toContain('attached')
    })

    it('refuses pictures for a model that does not read images, before any stream, asking the model nothing', async () => {
      const { send, documents, calls } = await setup({ images: false })
      documents.resolve({ documentKey: DOC })

      const response = await send('POST', STREAM, { ...BODY, images: [PNG] })

      expect(response.status).toBe(400)
      expect(await response.json()).toMatchObject({
        code: 'validation_failed',
        detail: expect.stringContaining('DeepSeek V4.1 Flash) does not read images')
      })
      expect(calls).toHaveLength(0)
    })

    it('still streams a request without pictures for a model that does not read images', async () => {
      const { send, documents } = await setup({ images: false })
      documents.resolve({ documentKey: DOC })

      const frames = await framesOf(await send('POST', STREAM, BODY))

      expect(frames.at(-1)?.event).toBe('result')
    })

    it.each([
      ['more than four pictures', { images: Array.from({ length: 5 }, () => PNG) }],
      ['a type no model reads', { images: [{ ...PNG, mimeType: 'image/svg+xml' }] }],
      ['an empty picture', { images: [{ ...PNG, data: '' }] }],
      ['a picture over its limit', { images: [{ ...PNG, data: 'a'.repeat(2_000_001) }] }],
      ['an unknown field on a picture', { images: [{ ...PNG, name: 'cat.png' }] }]
    ])('refuses %s, asking the model nothing', async (_name, extra) => {
      const { send, documents, calls } = await setup()
      documents.resolve({ documentKey: DOC })

      const response = await send('POST', STREAM, { ...BODY, ...extra })

      expect(response.status).toBe(400)
      expect(await response.json()).toMatchObject({ code: 'validation_failed' })
      expect(calls).toHaveLength(0)
    })

    it('accepts four pictures of the largest size with the largest profile, inside the body limit', async () => {
      const { send, documents } = await setup()
      documents.resolve({ documentKey: DOC })
      const largest = { mimeType: 'image/jpeg', data: 'a'.repeat(2_000_000) }

      const response = await send('POST', STREAM, {
        markdown: 'a'.repeat(200_000),
        request: 'a'.repeat(4000),
        images: [largest, largest, largest, largest]
      })

      expect(response.status).toBe(200)
      await response.text()
    })

    it('leaves the plain proposal as strict as it was: it takes no pictures', async () => {
      const { send, documents, calls } = await setup()
      documents.resolve({ documentKey: DOC })

      const response = await send('POST', PLAIN, { ...BODY, images: [PNG] })

      expect(response.status).toBe(400)
      expect(calls).toHaveLength(0)
    })

    it('tells a hub why the chosen model cannot take pictures', async () => {
      const { send } = await setup({ images: false })

      const response = await send('GET', '/profile/proposal/capabilities')

      expect(await response.json()).toEqual({
        stream: true,
        images: false,
        imagesReason: expect.stringContaining('The chosen model (DeepSeek V4.1 Flash) does not read images')
      })
    })

    it('tells a hub to choose a model when none is chosen', async () => {
      const { send } = await setup({ model: null, images: false })

      const response = await send('GET', '/profile/proposal/capabilities')

      expect(await response.json()).toEqual({
        stream: true,
        images: false,
        imagesReason: 'Choose a model on the Provider screen first.'
      })
    })
  })
})
