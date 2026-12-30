import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  createKeenableSource,
  KEENABLE_MALFORMED_MESSAGE,
  KEENABLE_RATE_LIMIT_MESSAGE,
  KEENABLE_RESULT_LIMIT,
  KEENABLE_SEARCH_URL,
  KEENABLE_SNIPPET_MAX_LENGTH,
  KEENABLE_TIMEOUT_MS,
  KEENABLE_TRANSPORT_MESSAGE
} from './index'

/** One request the fake fetch received. */
interface RecordedRequest {
  url: string
  method: string
  body: string | undefined
  headers: Headers
  signal: AbortSignal | null | undefined
  redirect: RequestInit['redirect']
}

/** A fake fetch that records each request and answers through `reply`. */
function fakeFetch(reply: (request: RecordedRequest) => Response | Promise<Response>) {
  const requests: RecordedRequest[] = []
  const fetch = async (input: string | URL | Request, init?: RequestInit): Promise<Response> => {
    const recorded: RecordedRequest = {
      url: String(input),
      method: init?.method ?? 'GET',
      body: typeof init?.body === 'string' ? init.body : undefined,
      headers: new Headers(init?.headers),
      signal: init?.signal,
      redirect: init?.redirect
    }
    requests.push(recorded)
    return await reply(recorded)
  }
  return { fetch: fetch as unknown as typeof globalThis.fetch, requests }
}

/** A JSON response with the given status. */
function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' }
  })
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('Keenable web search source', () => {
  it('POSTs the trimmed general query with fixed limits, headers and no credentials, and parses results bounded to five', async () => {
    const results = Array.from({ length: KEENABLE_RESULT_LIMIT + 2 }, (_, index) => ({
      title: `Resultado ${index + 1}`,
      url: index === 1 ? 'javascript:alert(1)' : `https://example.org/${index + 1}`,
      snippet: `Texto ${index + 1}`,
      internal: 'never-forwarded'
    }))
    const { fetch, requests } = fakeFetch(() => json({ results }))

    const result = await createKeenableSource({ fetch }).search('  coma entre sujeto y verbo  ')

    expect(result).toEqual({
      outcome: 'found',
      hits: [
        { title: 'Resultado 1', url: 'https://example.org/1', snippet: 'Texto 1' },
        { title: 'Resultado 2', snippet: 'Texto 2' },
        { title: 'Resultado 3', url: 'https://example.org/3', snippet: 'Texto 3' },
        { title: 'Resultado 4', url: 'https://example.org/4', snippet: 'Texto 4' },
        { title: 'Resultado 5', url: 'https://example.org/5', snippet: 'Texto 5' }
      ]
    })
    expect(KEENABLE_RESULT_LIMIT).toBe(5)
    expect(KEENABLE_SNIPPET_MAX_LENGTH).toBe(500)
    expect(KEENABLE_TIMEOUT_MS).toBeGreaterThan(0)
    expect(requests).toHaveLength(1)
    const [request] = requests
    expect(request?.url).toBe(KEENABLE_SEARCH_URL)
    expect(request?.url).toBe('https://api.keenable.ai/v1/search/public')
    expect(request?.method).toBe('POST')
    expect(request?.redirect).toBe('error')
    expect(request?.body).toBe(
      JSON.stringify({
        query: 'coma entre sujeto y verbo',
        objective:
          'Find authoritative general reference pages for an editorial writing doubt; prefer sources conceived for writing in Spanish by Spanish-speaking authors, publishers, universities and academies, not English manuals or their translations; avoid manuscript text.',
        max_results: 5,
        snippet_max_length: 500
      })
    )
    expect(Object.fromEntries((request?.headers ?? new Headers()).entries())).toEqual({
      'content-type': 'application/json',
      accept: 'application/json',
      'x-keenable-title': 'Stylistic Hub'
    })
    expect(request?.signal?.aborted).toBe(false)
  })

  it('bounds returned snippets to the requested maximum without splitting surrogate pairs', async () => {
    const long = 'a'.repeat(65_536)
    const pairs = `${'a'.repeat(KEENABLE_SNIPPET_MAX_LENGTH - 1)}😀${'b'.repeat(20)}`
    const { fetch } = fakeFetch(() =>
      json({
        results: [
          { title: 'Largo', url: 'https://example.org/largo', snippet: long },
          { title: 'Pares', url: 'https://example.org/pares', snippet: pairs }
        ]
      })
    )

    const result = await createKeenableSource({ fetch }).search('coma')

    expect(result).toEqual({
      outcome: 'found',
      hits: [
        {
          title: 'Largo',
          url: 'https://example.org/largo',
          snippet: 'a'.repeat(KEENABLE_SNIPPET_MAX_LENGTH)
        },
        {
          title: 'Pares',
          url: 'https://example.org/pares',
          snippet: 'a'.repeat(KEENABLE_SNIPPET_MAX_LENGTH - 1)
        }
      ]
    })
  })

  it('drops unusable URLs and missing snippets', async () => {
    const { fetch } = fakeFetch(() =>
      json({
        results: [
          { title: 'Sin URL', url: 'not a url' },
          { title: 'Vacía', url: '', snippet: null },
          { title: 'Protocolo', url: 'javascript:alert(1)' }
        ]
      })
    )

    expect(await createKeenableSource({ fetch }).search('coma')).toEqual({
      outcome: 'found',
      hits: [{ title: 'Sin URL' }, { title: 'Vacía' }, { title: 'Protocolo' }]
    })
  })

  it('treats an empty results array as a normal not_found', async () => {
    const { fetch } = fakeFetch(() => json({ results: [] }))

    expect(await createKeenableSource({ fetch }).search('zzzz')).toEqual({ outcome: 'not_found' })
  })

  it.each<[string, () => Response]>([
    ['invalid JSON', () => new Response('provider-secret is not json', { status: 200 })],
    ['a missing results array', () => json({})],
    ['a non-array results field', () => json({ results: 'nope' })],
    ['a result without title', () => json({ results: [{ url: 'https://example.org/' }] })],
    ['a result without url', () => json({ results: [{ title: 'Sin URL' }] })],
    ['a non-string title', () => json({ results: [{ title: 1, url: 'https://example.org/' }] })]
  ])('reports %s as a fixed malformed response without provider text', async (_name, reply) => {
    const { fetch } = fakeFetch(reply)
    const failure = await createKeenableSource({ fetch })
      .search('coma')
      .catch((error: Error) => error)

    expect(failure).toBeInstanceOf(Error)
    expect((failure as Error).message).toBe(KEENABLE_MALFORMED_MESSAGE)
    expect((failure as Error).message).not.toContain('provider-secret')
  })

  it('reports HTTP 429 as a fixed rate limit without provider text', async () => {
    const { fetch } = fakeFetch(() => new Response('rate limited provider-secret', { status: 429 }))
    const failure = await createKeenableSource({ fetch })
      .search('coma')
      .catch((error: Error) => error)

    expect(failure).toBeInstanceOf(Error)
    expect((failure as Error).message).toBe(KEENABLE_RATE_LIMIT_MESSAGE)
    expect((failure as Error).message).not.toContain('provider-secret')
  })

  it('reports HTTP failures, redirects and network errors as fixed transport failures without provider text', async () => {
    const replies: (() => Response | Promise<Response>)[] = [
      () => new Response('unavailable provider-secret', { status: 503 }),
      () => new Response('moved', { status: 302, headers: { location: 'https://elsewhere.example/' } }),
      () => Promise.reject(new TypeError('connect failed provider-secret'))
    ]
    for (const reply of replies) {
      const { fetch } = fakeFetch(reply)
      const failure = await createKeenableSource({ fetch })
        .search('coma')
        .catch((error: Error) => error)
      expect(failure).toBeInstanceOf(Error)
      expect((failure as Error).message).toBe(KEENABLE_TRANSPORT_MESSAGE)
      expect((failure as Error).message).not.toContain('provider-secret')
    }
  })

  it('does not contact Keenable when already cancelled and aborts an in-flight request with the caller signal', async () => {
    const preAborted = new AbortController()
    preAborted.abort()
    const untouched = fakeFetch(() => json({ results: [] }))
    await expect(
      createKeenableSource({ fetch: untouched.fetch }).search('coma', preAborted.signal)
    ).rejects.toThrow()
    expect(untouched.requests).toEqual([])

    let seen: AbortSignal | null | undefined
    let started = () => {}
    const ready = new Promise<void>((resolve) => (started = resolve))
    const pendingFetch = async (_input: string | URL | Request, init?: RequestInit) => {
      seen = init?.signal
      started()
      return await new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')))
      })
    }
    const controller = new AbortController()
    const pending = createKeenableSource({
      fetch: pendingFetch as unknown as typeof globalThis.fetch
    }).search('coma', controller.signal)
    await ready
    expect(seen?.aborted).toBe(false)
    const failure = pending.then(
      () => undefined,
      (error: unknown) => error as { name?: string }
    )
    controller.abort()
    expect((await failure)?.name).toBe('AbortError')
    expect(seen?.aborted).toBe(true)
  })

  it('bounds the request with its own deadline and reports a timeout as a transport failure', async () => {
    const deadline = new AbortController()
    const timeout = vi.spyOn(AbortSignal, 'timeout').mockReturnValueOnce(deadline.signal)
    const fetch = async (_input: string | URL | Request, init?: RequestInit) =>
      await new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')))
        deadline.abort()
      })
    const failure = await createKeenableSource({ fetch: fetch as unknown as typeof globalThis.fetch })
      .search('coma')
      .catch((error: Error) => error)

    expect(timeout).toHaveBeenCalledWith(KEENABLE_TIMEOUT_MS)
    expect((failure as Error).message).toBe(KEENABLE_TRANSPORT_MESSAGE)
  })
})
