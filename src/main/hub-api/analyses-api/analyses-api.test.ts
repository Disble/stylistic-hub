import { afterEach, describe, expect, it } from 'vitest'
import type { RunningAnalysis } from '../../../shared/bridge'
import {
  startFixtureServer,
  type Answer,
  type FixtureServer,
  type SeenRequest
} from '../__tests__/hub-server'
import { createAnalysesApi } from './analyses-api'

/** Servers of the current test, all closed afterwards. */
let open: FixtureServer[] = []

afterEach(async () => {
  await Promise.all(open.map((server) => server.close()))
  open = []
})

/** The running analysis the hub keeps from an answer. */
const RUNNING: RunningAnalysis = {
  id: '3f0e9d7c-0000-4000-8000-000000000001',
  documentTitle: 'Chapter 3',
  chunks: [{ status: 'completed' }, { status: 'running' }],
  progress: { pass: 'correction', section: 'writing' }
}

/** Starts a fixture server and the analyses API pointed at it. */
async function setup(answer: (request: SeenRequest) => Answer) {
  const server = await startFixtureServer(answer)
  open.push(server)
  return { api: createAnalysesApi(server.connection), seen: server.seen }
}

describe('analyses api', () => {
  it('asks for the running analyses and keeps only what the canvas shows', async () => {
    const { api, seen } = await setup(() => ({
      status: 200,
      body: {
        analyses: [
          {
            ...RUNNING,
            documentId: 'doc-1',
            status: 'running',
            profile: 'pending',
            createdAt: '2026-12-13T10:00:00Z',
            chunks: [
              { id: 'a', status: 'completed', suggestions: [] },
              { id: 'b', status: 'running' }
            ]
          }
        ]
      }
    }))

    await expect(api.running()).resolves.toEqual([RUNNING])

    expect(seen.map((r) => [r.method, r.url])).toEqual([['GET', '/api/v1/analyses?status=running']])
    expect(seen[0]?.authorization).toMatch(/^Bearer /)
  })

  it('reads an analysis without progress, as an older analysis reports it', async () => {
    const bare = { id: RUNNING.id, documentTitle: RUNNING.documentTitle, chunks: RUNNING.chunks }
    const { api } = await setup(() => ({ status: 200, body: { analyses: [bare] } }))

    await expect(api.running()).resolves.toEqual([{ ...bare, progress: null }])
  })

  it('answers an empty list from an older server, which has no such route', async () => {
    const { api } = await setup(() => ({ status: 404, body: { status: 404, detail: 'Not found.' } }))

    await expect(api.running()).resolves.toEqual([])
  })

  it('rejects an answer it does not understand', async () => {
    const { api } = await setup(() => ({ status: 200, body: { analyses: 'none' } }))

    await expect(api.running()).rejects.toThrow('does not understand')
  })
})
