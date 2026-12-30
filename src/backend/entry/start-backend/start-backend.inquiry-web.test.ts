import { describe, expect, it } from 'vitest'
import type { McpFetch } from '@earendil-works/pi-mcp'
import { createExaSource } from '../../adapters/exa'
import { EXA_FREE_LIMIT_MESSAGE, EXA_MCP_URL } from '../../adapters/exa/exa.constants'
import {
  createKeenableSource,
  KEENABLE_RATE_LIMIT_MESSAGE,
  KEENABLE_SEARCH_URL
} from '../../adapters/keenable'
import type { WebSearchSource } from '../../ports/research'
import { inquiryToolsFor } from './start-backend.helpers'

/** The initialize reply the MCP client reads, reduced to what it needs. */
const INITIALIZE_RESULT = {
  protocolVersion: '2025-11-25',
  capabilities: { tools: {} },
  serverInfo: { name: 'exa', version: '2' }
}

/** One JSON response. */
function json(body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'content-type': 'application/json' }
  })
}

/** An Exa MCP transport over `reply`, recording each URL it received. */
function fakeExaTransport(reply: () => unknown) {
  const urls: string[] = []
  const fetch: McpFetch = async (input, init) => {
    urls.push(String(input))
    const body =
      typeof init?.body === 'string' ? (JSON.parse(init.body) as { id?: number; method?: string }) : undefined
    if (body?.method === 'initialize') {
      return json({ jsonrpc: '2.0', id: body.id, result: INITIALIZE_RESULT })
    }
    if (body?.method === 'notifications/initialized') return new Response(null, { status: 202 })
    if (body?.method === 'tools/call') {
      return new Response(
        `event: message\ndata: ${JSON.stringify({
          jsonrpc: '2.0',
          id: body.id,
          result: reply()
        })}\n\n`,
        { status: 200, headers: { 'content-type': 'text/event-stream' } }
      )
    }
    throw new Error(`Unexpected request: ${String(body?.method)}`)
  }
  return { fetch, urls }
}

/** A fake Keenable fetch recording the requests it received. */
function fakeKeenableFetch(reply: () => Response) {
  const requests: { url: string; init?: RequestInit }[] = []
  const fetch = async (input: string | URL | Request, init?: RequestInit): Promise<Response> => {
    requests.push({ url: String(input), ...(init ? { init } : {}) })
    return reply()
  }
  return { fetch: fetch as unknown as typeof globalThis.fetch, requests }
}

/** The `search_web` tool of one question's tool list. */
function webToolOf(tools: ReturnType<ReturnType<typeof inquiryToolsFor>>) {
  const tool = tools.find((candidate) => candidate.name === 'search_web')
  if (!tool) throw new Error('Expected the web search tool.')
  return tool
}

describe('inquiry web recovery wiring', () => {
  it('keeps consent first and falls back to keyless Keenable after an Exa free-limit reply in HTTP 200', async () => {
    const exa = fakeExaTransport(() => ({
      isError: true,
      content: [
        {
          type: 'text',
          text: "You've hit Exa's free MCP rate limit.\nprovider-secret"
        }
      ]
    }))
    const keenable = fakeKeenableFetch(() =>
      json({
        results: [
          {
            title: 'Coma entre sujeto y verbo',
            url: 'https://academia.org.mx/consulta',
            snippet: 'Norma de la AML.'
          }
        ]
      })
    )
    const tools = inquiryToolsFor(
      undefined,
      createExaSource({ fetch: exa.fetch }),
      createKeenableSource({ fetch: keenable.fetch })
    )

    expect(tools()).toEqual([])
    expect(exa.urls).toEqual([])
    expect(keenable.requests).toEqual([])

    const web = webToolOf(tools(true))
    expect(await web.run({ query: '  coma entre sujeto y verbo  ' })).toEqual({
      outcome: 'found',
      results: [{ number: 1, title: 'Coma entre sujeto y verbo', snippet: 'Norma de la AML.' }],
      sources: [
        {
          number: 1,
          title: 'Coma entre sujeto y verbo',
          url: 'https://academia.org.mx/consulta',
          kind: 'web'
        }
      ]
    })
    expect(exa.urls.length).toBeGreaterThan(0)
    expect(exa.urls.every((url) => url === EXA_MCP_URL)).toBe(true)
    expect(keenable.requests).toHaveLength(1)
    const [request] = keenable.requests
    expect(request?.url).toBe(KEENABLE_SEARCH_URL)
    expect(request?.init?.body).toBe(
      JSON.stringify({
        query: 'coma entre sujeto y verbo',
        objective:
          'Find authoritative general reference pages for an editorial writing doubt; prefer sources conceived for writing in Spanish by Spanish-speaking authors, publishers, universities and academies, not English manuals or their translations; avoid manuscript text.',
        max_results: 5,
        snippet_max_length: 500
      })
    )
    expect(request?.init?.signal).toBeInstanceOf(AbortSignal)
  })

  it('does not contact the backup after an ordinary empty result or a non-limit failure', async () => {
    let backupCalls = 0
    const backup: WebSearchSource = {
      search: async () => {
        backupCalls += 1
        return { outcome: 'not_found' }
      }
    }
    const empty: WebSearchSource = { search: async () => ({ outcome: 'not_found' }) }
    const emptyTool = webToolOf(inquiryToolsFor(undefined, empty, backup)(true))

    expect(await emptyTool.run({ query: 'zzzz' })).toEqual({ outcome: 'not_found' })
    expect(backupCalls).toBe(0)

    const failure = new Error('La búsqueda en Exa falló.')
    const broken: WebSearchSource = {
      search: async () => {
        throw failure
      }
    }
    const brokenTool = webToolOf(inquiryToolsFor(undefined, broken, backup)(true))
    await expect(brokenTool.run({ query: 'coma' })).rejects.toBe(failure)
    expect(backupCalls).toBe(0)
  })

  it('keeps the Exa quota and the backup failure when the backup fails, without raw provider text', async () => {
    const quota: WebSearchSource = {
      search: async () => {
        throw new Error(EXA_FREE_LIMIT_MESSAGE)
      }
    }
    const keenable = fakeKeenableFetch(() => new Response('rate limited provider-secret', { status: 429 }))
    const web = webToolOf(
      inquiryToolsFor(undefined, quota, createKeenableSource({ fetch: keenable.fetch }))(true)
    )
    const failure = await web.run({ query: 'coma' }).catch((error: Error) => error)

    expect(failure).toBeInstanceOf(Error)
    expect((failure as Error).message).toContain(EXA_FREE_LIMIT_MESSAGE)
    expect((failure as Error).message).toContain(KEENABLE_RATE_LIMIT_MESSAGE)
    expect((failure as Error).message).not.toContain('provider-secret')
  })

  it('never forwards arbitrary backup error text and keeps the Exa quota', async () => {
    const quota: WebSearchSource = {
      search: async () => {
        throw new Error(EXA_FREE_LIMIT_MESSAGE)
      }
    }
    const unsafe: WebSearchSource = {
      search: async () => {
        throw new Error('QA_UNSAFE')
      }
    }
    const web = webToolOf(inquiryToolsFor(undefined, quota, unsafe)(true))
    const failure = await web.run({ query: 'coma' }).catch((error: Error) => error)

    expect(failure).toBeInstanceOf(Error)
    expect((failure as Error).message).toContain(EXA_FREE_LIMIT_MESSAGE)
    expect((failure as Error).message).not.toContain('QA_UNSAFE')
  })

  it('does not contact Exa or the backup when the caller already cancelled', async () => {
    const exa = fakeExaTransport(() => ({ content: [] }))
    const keenable = fakeKeenableFetch(() => json({ results: [] }))
    const web = webToolOf(
      inquiryToolsFor(
        undefined,
        createExaSource({ fetch: exa.fetch }),
        createKeenableSource({ fetch: keenable.fetch })
      )(true)
    )
    const controller = new AbortController()
    controller.abort()

    await expect(web.run({ query: 'coma' }, controller.signal)).rejects.toThrow()
    expect(exa.urls).toEqual([])
    expect(keenable.requests).toEqual([])
  })
})
