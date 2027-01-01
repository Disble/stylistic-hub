import { describe, expect, it } from 'vitest'
import type { CallToolResult, McpFetch } from '@earendil-works/pi-mcp'
import { createExaSource } from './index'

/** The initialize reply the MCP client reads, reduced to what it needs. */
const INITIALIZE_RESULT = {
  protocolVersion: '2025-11-25',
  capabilities: { tools: {} },
  serverInfo: { name: 'exa', version: '2' }
}

/** A JSON-RPC answer over plain JSON. */
function json(body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'content-type': 'application/json' }
  })
}

/** A fake MCP transport answering one text result. */
function fakeExa(text: string): McpFetch {
  return async (input, init) => {
    const body =
      typeof init?.body === 'string' ? (JSON.parse(init.body) as { id?: number; method?: string }) : undefined
    if (body?.method === 'initialize') {
      return json({ jsonrpc: '2.0', id: body.id, result: INITIALIZE_RESULT })
    }
    if (body?.method === 'notifications/initialized') return new Response(null, { status: 202 })
    if (body?.method !== 'tools/call') throw new Error(`Unexpected request at ${String(input)}`)
    const result: CallToolResult = { content: [{ type: 'text', text }] }
    return new Response(
      `event: message\ndata: ${JSON.stringify({ jsonrpc: '2.0', id: body.id, result })}\n\n`,
      { status: 200, headers: { 'content-type': 'text/event-stream' } }
    )
  }
}

describe('Exa multi-line titles', () => {
  it('keeps a multi-line title in the first result and the next result distinct', async () => {
    const text = [
      'Title: Coma entre sujeto',
      'y verbo',
      'URL: https://a.example/uno',
      'Published: N/A',
      'Author: A',
      'Highlights:',
      'Texto uno',
      '',
      '---',
      'Title: Segundo',
      'URL: https://a.example/dos',
      'Published: N/A',
      'Author: A',
      'Highlights:',
      'Texto dos'
    ].join('\n')

    expect(await createExaSource({ fetch: fakeExa(text) }).search('coma')).toEqual({
      outcome: 'found',
      hits: [
        {
          title: 'Coma entre sujeto y verbo',
          url: 'https://a.example/uno',
          snippet: 'Texto uno'
        },
        { title: 'Segundo', url: 'https://a.example/dos', snippet: 'Texto dos' }
      ]
    })
  })

  it('keeps a multi-line title in the last result from mixing its header into the previous snippet', async () => {
    const text = [
      'Title: Primero',
      'URL: https://a.example/uno',
      'Published: N/A',
      'Author: A',
      'Highlights:',
      'Texto uno',
      '',
      '---',
      'Title: Último',
      'con dos líneas',
      'URL: https://a.example/dos',
      'Published: N/A',
      'Author: A',
      'Highlights:',
      'Texto dos'
    ].join('\n')

    expect(await createExaSource({ fetch: fakeExa(text) }).search('coma')).toEqual({
      outcome: 'found',
      hits: [
        { title: 'Primero', url: 'https://a.example/uno', snippet: 'Texto uno' },
        {
          title: 'Último con dos líneas',
          url: 'https://a.example/dos',
          snippet: 'Texto dos'
        }
      ]
    })
  })
})
