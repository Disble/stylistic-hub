import { describe, expect, it, vi } from 'vitest'
import type { ObservabilityService } from '../../observability/observability-service'
import { createObservabilityMcp } from './mcp'

/** An analysis the stub knows. */
const KNOWN = '9b34d854-0136-4120-bfe3-300a8ecbcc0e'
/** An analysis it does not. */
const UNKNOWN = '0f5c1c2e-7a1d-4a55-8d0f-6f1b2f8e9a10'

/** The tools the endpoint offers, one per operation of the service. */
const TOOLS = ['totals', 'breakdown', 'series', 'analyses', 'requests', 'suggestions', 'analysis', 'text']

/** A step of the known analysis, with the three long texts the record keeps. */
const STEP = {
  id: 'span-1',
  step: 'correction',
  system: 'You correct.',
  input: 'Había muchas razones.',
  output: '[]'
}

/** A step that calls no model: it keeps no system prompt, and this one nothing else either. */
const LOCAL = { id: 'span-2', step: 'save', system: null, input: null, output: null }

/** A service that answers a fixed value to each operation, and remembers what it was asked. */
function stubService() {
  const page = { items: [], total: 0 }
  const service = {
    totals: vi.fn(async () => ({ requests: 3 })),
    breakdown: vi.fn(async () => [{ key: 'm-big' }]),
    series: vi.fn(async () => [{ day: '2026-12-10' }]),
    analyses: vi.fn(async () => page),
    requests: vi.fn(async () => page),
    suggestions: vi.fn(async () => ({ ...page, requests: 0, analyses: 0 })),
    analysis: vi.fn(async (id: string) =>
      id === KNOWN ? { analysisId: KNOWN, spans: [STEP, LOCAL], suggestions: [{ id: 's-1' }] } : undefined
    )
  }
  return { service, mcp: createObservabilityMcp(service as unknown as ObservabilityService) }
}

/** What an answer's message holds, as far as these tests read it. */
interface McpMessage {
  error?: unknown
  result: {
    serverInfo: { name: string }
    capabilities: object
    tools: {
      name: string
      description: string
      annotations: { readOnlyHint: boolean }
      inputSchema: { properties?: Record<string, unknown> }
    }[]
    isError?: boolean
    content: { text: string }[]
  }
}

/** Sends one JSON-RPC message to the endpoint, as an MCP client does, and returns the answer's message. */
async function rpc(
  mcp: (request: Request) => Promise<Response>,
  method: string,
  params: unknown = {}
): Promise<{ status: number; message: McpMessage }> {
  const response = await mcp(
    new Request('https://localhost:3000/api/v1/observability/mcp', {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params })
    })
  )
  const text = await response.text()
  const data = text.split('\n').find((line) => line.startsWith('data:'))
  return { status: response.status, message: JSON.parse(data ? data.slice(5) : text) }
}

/** What `initialize` sends. */
const INITIALIZE = {
  protocolVersion: '2025-06-18',
  capabilities: {},
  clientInfo: { name: 'test-agent', version: '1' }
}

describe('createObservabilityMcp', () => {
  it('initializes with no session', async () => {
    const { mcp } = stubService()

    const { status, message } = await rpc(mcp, 'initialize', INITIALIZE)

    expect(status).toBe(200)
    expect(message.result.serverInfo.name).toBe('stylistic-hub-observability')
    expect(message.result.capabilities).toHaveProperty('tools')
  })

  it('lists one read-only tool per operation of the service, each described', async () => {
    const { mcp } = stubService()

    const { message } = await rpc(mcp, 'tools/list')

    const tools = message.result.tools
    expect(tools.map((tool) => tool.name).sort()).toEqual([...TOOLS].sort())
    for (const tool of tools) {
      expect(tool.description.length).toBeGreaterThan(30)
      expect(tool.annotations.readOnlyHint).toBe(true)
    }
    expect(Object.keys(tools.find((tool) => tool.name === 'requests')?.inputSchema.properties ?? {})).toEqual(
      expect.arrayContaining(['from', 'to', 'step', 'model', 'search', 'sort', 'limit', 'offset'])
    )
  })

  it("answers the routes' own JSON as text, with the arguments checked and split as the routes do", async () => {
    const { mcp, service } = stubService()

    const totals = await rpc(mcp, 'tools/call', { name: 'totals', arguments: { step: 'correction' } })
    const breakdown = await rpc(mcp, 'tools/call', { name: 'breakdown', arguments: { by: 'model' } })
    await rpc(mcp, 'tools/call', { name: 'analyses', arguments: { analysis: 'latest' } })
    await rpc(mcp, 'tools/call', {
      name: 'requests',
      arguments: { sort: 'duration', limit: 5, model: 'm-big' }
    })

    expect(JSON.parse(totals.message.result.content[0]?.text ?? '')).toEqual({ requests: 3 })
    expect(JSON.parse(breakdown.message.result.content[0]?.text ?? '')).toEqual({ rows: [{ key: 'm-big' }] })
    expect(service.totals).toHaveBeenCalledWith({ step: 'correction' })
    expect(service.analyses).toHaveBeenCalledWith(
      { analysis: 'latest' },
      { search: undefined },
      { limit: 50, offset: 0 }
    )
    expect(service.breakdown).toHaveBeenCalledWith({}, 'model')
    expect(service.requests).toHaveBeenCalledWith(
      { model: 'm-big' },
      { minDurationMs: undefined, minRejected: undefined, search: undefined, sort: 'duration' },
      { limit: 5, offset: 0 }
    )
  })

  it('answers one analysis with the length of each long text in place of the text, so it fits an agent', async () => {
    const { mcp } = stubService()

    const { message } = await rpc(mcp, 'tools/call', { name: 'analysis', arguments: { analysisId: KNOWN } })

    expect(JSON.parse(message.result.content[0]?.text ?? '')).toEqual({
      analysisId: KNOWN,
      spans: [
        { id: 'span-1', step: 'correction', textLengths: { system: 12, input: 21, output: 2 } },
        { id: 'span-2', step: 'save', textLengths: { system: 0, input: 0, output: 0 } }
      ],
      suggestions: [{ id: 's-1' }]
    })
  })

  it.each(['system', 'input', 'output'] as const)(
    'answers the %s of one step as it was, plain text',
    async (text) => {
      const { mcp } = stubService()

      const { message } = await rpc(mcp, 'tools/call', {
        name: 'text',
        arguments: { analysisId: KNOWN, spanId: 'span-1', text }
      })

      expect(message.result.isError).toBeFalsy()
      expect(message.result.content[0]?.text).toBe(STEP[text])
    }
  )

  it('answers an empty text for a text the step does not keep', async () => {
    const { mcp } = stubService()

    const { message } = await rpc(mcp, 'tools/call', {
      name: 'text',
      arguments: { analysisId: KNOWN, spanId: 'span-2', text: 'system' }
    })

    expect(message.result.isError).toBeFalsy()
    expect(message.result.content[0]?.text).toBe('')
  })

  it('answers a tool error for a step or an analysis nothing was recorded for', async () => {
    const { mcp } = stubService()

    const noStep = await rpc(mcp, 'tools/call', {
      name: 'text',
      arguments: { analysisId: KNOWN, spanId: 'span-9', text: 'input' }
    })
    const noAnalysis = await rpc(mcp, 'tools/call', {
      name: 'text',
      arguments: { analysisId: UNKNOWN, spanId: 'span-1', text: 'input' }
    })

    expect(noStep.message.result.isError).toBe(true)
    expect(noStep.message.result.content[0]?.text).toContain('No step span-9')
    expect(noAnalysis.message.result.isError).toBe(true)
    expect(noAnalysis.message.result.content[0]?.text).toContain(`No analysis ${UNKNOWN}`)
  })

  it('answers one analysis, and a tool error for one nothing recorded', async () => {
    const { mcp } = stubService()

    const known = await rpc(mcp, 'tools/call', { name: 'analysis', arguments: { analysisId: KNOWN } })
    const unknown = await rpc(mcp, 'tools/call', { name: 'analysis', arguments: { analysisId: UNKNOWN } })

    expect(known.message.result.isError).toBeFalsy()
    expect(unknown.status).toBe(200)
    expect(unknown.message.result.isError).toBe(true)
    expect(unknown.message.result.content[0]?.text ?? '').toContain(`No analysis ${UNKNOWN}`)
  })

  it.each([
    ['an unknown dimension', 'breakdown', { by: 'color' }],
    ['a limit over 200', 'analyses', { limit: 500 }],
    ['an instant with no offset', 'totals', { from: '2026-12-10' }],
    ['no dimension', 'breakdown', {}],
    ['an id that is no UUID', 'analysis', { analysisId: 'known' }]
  ])('answers an MCP error, not a 500, for %s', async (_name, name, args) => {
    const { mcp, service } = stubService()

    const { status, message } = await rpc(mcp, 'tools/call', { name, arguments: args })

    expect(status).toBe(200)
    expect(message.error ?? message.result.isError).toBeTruthy()
    expect(service.breakdown).not.toHaveBeenCalled()
    expect(service.analyses).not.toHaveBeenCalled()
    expect(service.totals).not.toHaveBeenCalled()
  })

  it('refuses to open a stream or a session: GET and DELETE are not allowed', async () => {
    const { mcp } = stubService()

    for (const method of ['GET', 'DELETE']) {
      const response = await mcp(new Request('https://localhost:3000/api/v1/observability/mcp', { method }))
      expect(response.status).toBe(405)
    }
  })

  it.each([
    ['totals', {}],
    ['breakdown', { by: 'step' }],
    ['series', {}],
    ['analyses', { search: 'text' }],
    ['requests', {}],
    ['suggestions', { decision: 'none' }],
    ['analysis', { analysisId: KNOWN }]
  ])('answers the %s tool with valid arguments', async (name, args) => {
    const { mcp } = stubService()

    const { message } = await rpc(mcp, 'tools/call', { name, arguments: args })

    expect(message.result.isError).toBeFalsy()
    expect(() => JSON.parse(message.result.content[0]?.text ?? '')).not.toThrow()
  })

  it('answers a tool error, with the text of what was thrown, when the service fails', async () => {
    const { mcp, service } = stubService()
    service.totals.mockRejectedValueOnce('the file is gone')
    service.series.mockRejectedValueOnce(new Error('disk full'))

    const plain = await rpc(mcp, 'tools/call', { name: 'totals', arguments: {} })
    const error = await rpc(mcp, 'tools/call', { name: 'series', arguments: {} })

    expect([plain.message.result.isError, plain.message.result.content[0]?.text]).toEqual([
      true,
      'the file is gone'
    ])
    expect(error.message.result.content[0]?.text).toBe('disk full')
  })
})
