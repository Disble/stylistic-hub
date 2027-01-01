import { vi } from 'vitest'
import type { CanvasService } from '../../../experiments/canvas'
import type { ExperimentsService } from '../../../experiments/experiments-service'
import type { ObservabilityService } from '../../../observability/observability-service'
import { createObservabilityMcp } from '../mcp'

/** An analysis the stub knows. */
export const KNOWN = '9b34d854-0136-4120-bfe3-300a8ecbcc0e'
/** An analysis it does not. */
export const UNKNOWN = '0f5c1c2e-7a1d-4a55-8d0f-6f1b2f8e9a10'

/** The tools the endpoint offers, one per operation of the service. */
export const TOOLS = [
  'totals',
  'breakdown',
  'series',
  'analyses',
  'requests',
  'suggestions',
  'analysis',
  'text'
]

/** A step of the known analysis, with the three long texts the record keeps. */
export const STEP = {
  id: 'span-1',
  step: 'correction',
  system: 'You correct.',
  input: 'Había muchas razones.',
  output: '[]'
}

/** A step that calls no model: it keeps no system prompt, and this one nothing else either. */
const LOCAL = { id: 'span-2', step: 'save', system: null, input: null, output: null }

/** A model step that belongs to no analysis, as the experiments stub knows it. */
export const UNATTACHED = 'm-feedback'

/** The synthetic recorded texts of that step, one per kind. */
export const UNATTACHED_TEXT = {
  system: 'You are the feedback agent.',
  input: 'Comentario sintético de la autora.',
  output: '{"status":"ignored","decisionSummary":"Nada."}'
} as const

/** A test the experiments stub knows. */
export const TEST_ID = '4b7c2a90-5d3e-4f6a-8b1c-2d3e4f5a6b7c'

/** The record the experiments stub answers for `TEST_ID`: its two steps in order and a suggestion. */
export const TEST_RECORD = {
  analysisId: TEST_ID,
  documentKey: 'doc-1',
  spans: [STEP, LOCAL],
  suggestions: [
    {
      id: 'ts-1',
      spanId: 'span-1',
      chunkId: 'c-1',
      part: 0,
      position: 0,
      category: 'gramatica',
      severity: 'high',
      case: null,
      origin: 'model',
      body: { anchor: 'fuistes', suggestedText: 'fuiste' },
      decision: 'accept'
    }
  ]
}

/** A service that answers a fixed value to each operation, and remembers what it was asked. */
export function stubService() {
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
      inputSchema: { properties?: Record<string, unknown>; required?: string[] }
    }[]
    isError?: boolean
    content: { text: string }[]
  }
}

/** Sends one JSON-RPC message to the endpoint, as an MCP client does, and returns the answer's message. */
export async function rpc(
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
export const INITIALIZE = {
  protocolVersion: '2025-06-18',
  capabilities: {},
  clientInfo: { name: 'test-agent', version: '1' }
}

/** The tools that open or plan something, or place a card; none spends: the user starts a test in the hub. */
export const EXPERIMENT_WRITES = [
  'experiment_open',
  'experiment_question',
  'test_plan',
  'test_repeat',
  'canvas_place',
  'canvas_change',
  'canvas_remove'
]

/** The tools that only read experiments. */
export const EXPERIMENT_READS = ['experiments', 'experiment', 'test_record', 'canvas']

/** A service for experiments that answers a fixed value to each operation, and remembers what it was asked. */
export function stubExperiments(enabled: () => boolean = () => true) {
  const service = {
    open: vi.fn(async () => ({ id: 'e1', name: 'Voseo' })),
    list: vi.fn(async () => [{ id: 'e1', name: 'Voseo' }]),
    get: vi.fn(async (id: string) => {
      if (id !== 'e1') throw new Error(`No experiment ${id}.`)
      return { id: 'e1', name: 'Voseo', tests: [{ id: 't1', state: 'planned' }] }
    }),
    plan: vi.fn(async () => ({
      id: 't1',
      state: 'planned',
      estimate: { cost: 0.4, tokens: 900, requests: 3 }
    })),
    setQuestion: vi.fn(async ({ experimentId, question }: { experimentId: string; question: string }) => {
      if (experimentId !== 'e1') throw new Error(`No experiment ${experimentId}.`)
      return { id: 'e1', name: 'Voseo', question }
    }),
    run: vi.fn(async () => ({ id: 't1', state: 'running' })),
    repeat: vi.fn(async () => ({ id: 't2', state: 'planned' })),
    record: vi.fn(async (testId: string): Promise<Record<string, unknown>> => {
      if (testId !== TEST_ID) throw new Error(`No test ${testId}.`)
      return TEST_RECORD
    }),
    recordedStepText: vi.fn(async (spanId: string, text: keyof typeof UNATTACHED_TEXT) => {
      if (spanId !== UNATTACHED) throw new Error(`No step ${spanId}.`)
      return UNATTACHED_TEXT[text]
    })
  }
  const canvas = {
    cards: vi.fn(async () => [{ id: 'c1', kind: 'choose_one', choice: 'Today' }]),
    place: vi.fn(async () => ({ id: 'c2', kind: 'requirements' })),
    change: vi.fn(async () => ({ id: 'c2', x: 9 })),
    remove: vi.fn(async () => undefined),
    choose: vi.fn(async () => ({ id: 'c1' })),
    comment: vi.fn(async () => ({ id: 'c1' }))
  }
  const mcp = createObservabilityMcp(stubService().service as unknown as ObservabilityService, {
    service: service as unknown as ExperimentsService,
    canvas: canvas as unknown as CanvasService,
    enabled
  })
  return { service, canvas, mcp }
}

/** The text a tool answered, parsed. */
export function answer(result: McpMessage['result']): unknown {
  return JSON.parse(result.content[0]?.text ?? '')
}
