import { describe, expect, it } from 'vitest'
import { CHUNK, DOC, useApiV1 } from './__tests__/harness'

describe('API v1 running analyses', { timeout: 30_000 }, () => {
  const setup = useApiV1()

  /** Another document id. */
  const OTHER = '7a8b9c0d-1e2f-4a3b-8c4d-5e6f7a8b9c0d'
  /** A third document id. */
  const THIRD = '8b9c0d1e-2f3a-4b4c-9d5e-6f7a8b9c0d1e'

  it('answers an empty list when no analysis is running', async () => {
    const { send } = await setup()

    const response = await send('GET', '/analyses?status=running')

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ analyses: [] })
  })

  it('lists only the running analyses, most recent first, with the document title', async () => {
    const { send, release } = await setup({
      hold: true,
      correctionProgress: [{ type: 'thinking-start' }, { type: 'writing' }, { type: 'checking' }]
    })
    const start = async (documentId: string, title?: string) => {
      const body = { genre: 'general', chunks: [CHUNK], ...(title && { title }) }
      const started = await send('POST', `/documents/${documentId}/analyses`, body)
      await new Promise((resolve) => setTimeout(resolve, 5))
      return ((await started.json()) as { id: string }).id
    }
    const canceled = await start(THIRD)
    const titled = await start(DOC, 'La casa del río')
    const untitled = await start(OTHER)
    await send('POST', `/analyses/${canceled}/cancel`)

    let listed: { id: string; progress: unknown }[] = []
    for (
      let i = 0;
      i < 100 && !(listed.length === 2 && listed.every((analysis) => analysis.progress));
      i += 1
    ) {
      await new Promise((resolve) => setTimeout(resolve, 50))
      listed = ((await (await send('GET', '/analyses?status=running')).json()) as { analyses: typeof listed })
        .analyses
    }

    expect(listed.map((analysis) => analysis.id)).toEqual([untitled, titled])
    expect(listed).toEqual([
      expect.objectContaining({
        id: untitled,
        documentId: OTHER,
        documentTitle: null,
        status: 'running',
        progress: { pass: 'correction', section: 'checking' },
        chunks: [expect.objectContaining({ id: CHUNK.id, status: 'running' })]
      }),
      expect.objectContaining({
        id: titled,
        documentId: DOC,
        documentTitle: 'La casa del río',
        progress: { pass: 'correction', section: 'checking' }
      })
    ])
    release()
  })

  it.each(['/analyses', '/analyses?status=completed', '/analyses?status='])(
    'refuses %s with a validation_failed problem',
    async (path) => {
      const { send } = await setup()

      const response = await send('GET', path)

      expect(response.status).toBe(400)
      expect(await response.json()).toMatchObject({ code: 'validation_failed' })
    }
  )
})
