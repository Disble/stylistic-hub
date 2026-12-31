import { describe, expect, it } from 'vitest'
import { useApiV1 } from './__tests__/harness'

/** A first question about a deletion. */
const start = {
  question: 'Why this deletion?',
  card: {
    id: '0123456789abcdef',
    type: 'track-change',
    category: 'Style',
    severity: 'low',
    context: 'A quiet lake.',
    anchor: 'quiet',
    suggestedText: '',
    justification: 'Avoid repetition.'
  },
  surrounding: { before: 'A quiet evening.', after: 'Nothing stirred.' }
}

describe('API v1 editorial inquiry progress and stop', { timeout: 30000 }, () => {
  const setup = useApiV1()

  it('reports the answer text written so far as partial while the final answer is written, and stores none', async () => {
    const { send, inquiries, release } = await setup({
      hold: true,
      inquiry: {
        source: {
          search: async () => ({ outcome: 'not_found' }),
          entry: async () => ({ outcome: 'not_found' })
        },
        calls: [],
        answer: 'La norma lo pide.',
        answerParts: ['La norma', 'La norma lo pide.']
      }
    })
    const progressId = 'progress-partial-1'
    const pending = send('POST', '/inquiries', { ...start, progressId })
    let live: { steps: { kind: string; state: string }[]; partial?: string } = { steps: [] }
    for (let i = 0; i < 100; i += 1) {
      live = (await (await send('GET', `/inquiries/progress/${progressId}`)).json()) as typeof live
      if (live.partial !== undefined) break
      await new Promise((resolve) => setTimeout(resolve, 10))
    }
    release()
    const response = await pending
    const reply = (await response.json()) as { threadId: string; partial?: unknown }

    expect(response.status).toBe(200)
    expect(live.partial).toBe('La norma lo pide.')
    expect(live.steps).toContainEqual(expect.objectContaining({ kind: 'write_answer', state: 'running' }))
    expect(reply).not.toHaveProperty('partial')
    expect(inquiries.get(reply.threadId)?.turns[0]).not.toHaveProperty('partial')
    expect(await (await send('GET', `/inquiries/progress/${progressId}`)).json()).toEqual({ steps: [] })

    const doc = (await (await send('GET', '/openapi.json')).json()) as { paths: Record<string, unknown> }
    expect(doc.paths['/inquiries/availability']).toMatchObject({
      get: {
        responses: {
          200: {
            content: {
              'application/json': {
                schema: {
                  properties: {
                    models: { items: { properties: { provider: { type: 'string' } } } }
                  }
                }
              }
            }
          }
        }
      }
    })
    expect(doc.paths['/inquiries/progress/{progressId}']).toMatchObject({
      get: {
        responses: {
          200: {
            content: {
              'application/json': { schema: { properties: { partial: { type: 'string' } } } }
            }
          }
        }
      },
      delete: { responses: { 204: { description: expect.any(String) } } }
    })
  })

  it('stops the running question with DELETE, stores no turn and allows asking it again', async () => {
    const { send, inquiries, release } = await setup({
      hold: true,
      inquiry: {
        source: {
          search: async () => ({ outcome: 'not_found' }),
          entry: async () => ({ outcome: 'not_found' })
        },
        calls: [],
        answer: 'Respuesta.',
        holdFor: (index) => index === 1
      }
    })
    const first = await send('POST', '/inquiries', start)
    const { threadId } = (await first.json()) as { threadId: string }
    expect(inquiries.get(threadId)?.turns).toHaveLength(1)
    const progressId = 'progress-stop-001'
    const pending = send('POST', '/inquiries', { threadId, question: 'Otra', progressId })
    let live: { steps: { kind: string }[] } = { steps: [] }
    for (let i = 0; i < 100; i += 1) {
      live = (await (await send('GET', `/inquiries/progress/${progressId}`)).json()) as typeof live
      if (live.steps.length > 0) break
      await new Promise((resolve) => setTimeout(resolve, 10))
    }
    expect(live.steps.length).toBeGreaterThan(0)

    const stopped = await send('DELETE', `/inquiries/progress/${progressId}`)

    expect(stopped.status).toBe(204)
    await expect(pending).rejects.toThrow(/aborted/i)
    expect(inquiries.get(threadId)?.turns).toHaveLength(1)
    expect((await send('DELETE', `/inquiries/progress/${progressId}`)).status).toBe(204)
    release()
    const again = await send('POST', '/inquiries', {
      threadId,
      question: 'Otra',
      progressId: 'progress-stop-002'
    })
    expect(again.status).toBe(200)
    expect(inquiries.get(threadId)?.turns).toHaveLength(2)
  })
})
