import { createHmac, randomUUID } from 'node:crypto'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { OpenAPIHono } from '@hono/zod-openapi'
import { describe, expect, it } from 'vitest'
import { createObservabilityService } from '../../../observability/observability-service'
import { createDuckDbFile } from '../../duckdb/file'
import { createDuckDbReader } from '../../duckdb/reader'
import { createObservabilityMcp } from '../../mcp'
import { SqliteAnalysisRepository } from '../../sqlite/analysis-repository'
import { openDatabase } from '../../sqlite/database'
import { SqliteDocumentRepository } from '../../sqlite/document-repository'
import { experimentsOver } from '../api-v1/__tests__/experiments'
import { createHttpApp } from './app'
import { fromPeer, local, moduleToken, proofOf, shell, token, trusted } from './__tests__/shells'

/** Port the trusted app under test serves on. */
const port = trusted.port

/** What an MCP answer's `result` holds, as far as these tests read it. */
interface McpResult {
  serverInfo: { name: string }
  tools: unknown[]
  isError?: boolean
  content: { text: string }[]
}

describe('createHttpApp', () => {
  describe('the agent token and the MCP endpoint', () => {
    /** The agent's token as the hub derives it: HMAC-SHA256 of "agent:observability" keyed by the hub token. */
    const agent = createHmac('sha256', token).update('agent:observability').digest('hex')
    /** The MCP endpoint's path. */
    const MCP = '/api/v1/observability/mcp'
    /** An app with a module that may only read the status. */
    const withModule = shell(trusted, {
      modules: [{ id: 'module-a', dir: tmpdir(), version: '1.0.0.0', scopes: ['status'] }]
    })
    /** A request to `path` with `bearer` (none when undefined), from the task pane. */
    const call = (path: string, bearer: string | undefined, init: RequestInit = {}) =>
      withModule.request(
        path,
        {
          ...init,
          headers: {
            host: `localhost:${port}`,
            origin: `https://localhost:${port}`,
            'content-type': 'application/json',
            accept: 'application/json, text/event-stream',
            ...(bearer === undefined ? {} : { authorization: `Bearer ${bearer}` })
          }
        },
        fromPeer('127.0.0.1')
      )
    /** A JSON-RPC message to the MCP endpoint. */
    const rpc = (bearer: string | undefined, method: string, params: unknown = {}) =>
      call(MCP, bearer, { method: 'POST', body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) })
    /** The message an MCP answer carries, plain or as one server-sent event. */
    const messageOf = async (response: Response) => {
      const text = await response.text()
      const data = text.split('\n').find((line) => line.startsWith('data:'))
      return JSON.parse(data ? data.slice(5) : text) as { result: McpResult }
    }

    it('serves initialize, tools/list and a tool call to the agent token', async () => {
      const init = await rpc(agent, 'initialize', {
        protocolVersion: '2025-06-18',
        capabilities: {},
        clientInfo: { name: 'test-agent', version: '1' }
      })
      const list = await rpc(agent, 'tools/list')
      const totals = await rpc(agent, 'tools/call', { name: 'totals', arguments: {} })

      expect(init.status).toBe(200)
      expect((await messageOf(init)).result.serverInfo.name).toBe('stylistic-hub-observability')
      expect((await messageOf(list)).result.tools).toHaveLength(8)
      const call = (await messageOf(totals)).result
      expect(call.isError).toBeFalsy()
      expect(JSON.parse(call.content[0]?.text ?? '')).toMatchObject({ requests: 0, suggestions: 0 })
    })

    it('serves the hub token too', async () => {
      expect((await rpc(token, 'tools/list')).status).toBe(200)
    })

    it('answers 401 to a request with no token, a wrong one, or a module token without the scope', async () => {
      for (const bearer of [undefined, 'f'.repeat(64), moduleToken('module-a')]) {
        const response = await rpc(bearer, 'tools/list')
        expect(response.status).toBe(401)
        expect(response.headers.get('content-type')).toContain('application/problem+json')
      }
    })

    it('lets the agent token read the observability routes and refuses it on every other route', async () => {
      const spec = (await (await call('/api/v1/openapi.json', token)).json()) as {
        paths: Record<string, Record<string, unknown>>
      }
      const paths = Object.entries(spec.paths)
      expect(paths.length).toBeGreaterThan(20)

      for (const [path, item] of paths) {
        for (const method of Object.keys(item)) {
          const url = `/api/v1${path.replace(/\{[^}]+\}/g, '3f1c2b8e-4d5a-4e6f-9a7b-1c2d3e4f5a6b')}`
          const status = (await call(url, agent, { method: method.toUpperCase() })).status
          if (path.startsWith('/observability/')) expect(status, `${method} ${url}`).not.toBe(401)
          else expect(status, `${method} ${url}`).toBe(401)
        }
      }
      expect((await call('/api/v1/openapi.json', agent)).status).toBe(401)
    })

    it('starts a test for the hub token only, never for the agent or for a module', async () => {
      const start = '/api/v1/experiments/tests/3f1c2b8e-4d5a-4e6f-9a7b-1c2d3e4f5a6b/start'

      const [asAgent, asModule, asHub] = await Promise.all(
        [agent, moduleToken('module-a'), token].map((bearer) => call(start, bearer, { method: 'POST' }))
      )

      expect(asAgent?.status).toBe(401)
      expect(asModule?.status).toBe(401)
      // The hub token passes the guard and reaches the service, which has no such test.
      expect(asHub?.status).toBe(404)
    })

    it('closes an experiment for the hub token only, never for the agent or for a module', async () => {
      const close = '/api/v1/experiments/3f1c2b8e-4d5a-4e6f-9a7b-1c2d3e4f5a6b/close'

      const [asAgent, asModule, asHub] = await Promise.all(
        [agent, moduleToken('module-a'), token].map((bearer) => call(close, bearer, { method: 'POST' }))
      )

      expect(asAgent?.status).toBe(401)
      expect(asModule?.status).toBe(401)
      // The hub token passes the guard and reaches the service, which has no such experiment.
      expect(asHub?.status).toBe(404)
    })

    it('keeps the test record route for the hub token only, never for the agent or a module', async () => {
      const record = '/api/v1/experiments/tests/3f1c2b8e-4d5a-4e6f-9a7b-1c2d3e4f5a6b/record'

      const [asAgent, asModule, asHub] = await Promise.all(
        [agent, moduleToken('module-a'), token].map((bearer) => call(record, bearer))
      )

      expect(asAgent?.status).toBe(401)
      expect(asModule?.status).toBe(401)
      // The hub token passes the guard and reaches the service, which has no such test.
      expect(asHub?.status).toBe(404)
    })

    it('stores a comment on a card for the hub token only, never for the agent or for a module', async () => {
      const comment = '/api/v1/experiments/cards/3f1c2b8e-4d5a-4e6f-9a7b-1c2d3e4f5a6b/comment'

      const [asAgent, asModule, asHub] = await Promise.all(
        [agent, moduleToken('module-a'), token].map((bearer) =>
          call(comment, bearer, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ comment: 'Why?' })
          })
        )
      )

      expect(asAgent?.status).toBe(401)
      expect(asModule?.status).toBe(401)
      // The hub token passes the guard and reaches the service, which has no such card.
      expect(asHub?.status).toBe(404)
    })

    it('starts an experiment for the hub token only, never for the agent, a module or no token', async () => {
      const create = '/api/v1/experiments'
      const body = JSON.stringify({ name: 'Dialogue dash', suggestionId: 's-1' })

      const [asAgent, asModule, unsigned, asHub] = await Promise.all(
        [agent, moduleToken('module-a'), undefined, token].map((bearer) =>
          call(create, bearer, { method: 'POST', body })
        )
      )

      expect(asAgent?.status).toBe(401)
      expect(asModule?.status).toBe(401)
      expect(unsigned?.status).toBe(401)
      // The hub token passes the guard and reaches the service, which has no such suggestion.
      expect(asHub?.status).toBe(404)
      expect(await asHub?.json()).toMatchObject({
        code: 'not_found',
        detail: 'The hub has no suggestion s-1.'
      })
    })

    it('keeps the MCP tool that opens an experiment answering its own tool error for an unknown suggestion', async () => {
      // The real experiments service over a hub database, behind the real MCP endpoint: the agent asks it to open
      // an experiment from a suggestion the hub does not have.
      const db = openDatabase(':memory:')
      const path = join(tmpdir(), `hub-mcp-test-${randomUUID()}`, 'observability.duckdb')
      const observability = createObservabilityService({
        reader: createDuckDbReader({ path, file: createDuckDbFile({ path }) }),
        analyses: new SqliteAnalysisRepository(db),
        documents: new SqliteDocumentRepository(db)
      })
      const experiments = experimentsOver(db)
      const fresh = createHttpApp({
        access: trusted,
        token,
        moduleToken,
        hubProof: proofOf,
        router: new OpenAPIHono(),
        modules: [],
        mcp: createObservabilityMcp(observability, {
          service: experiments.service,
          canvas: experiments.canvas,
          enabled: () => true
        })
      })

      const opened = await messageOf(
        await fresh.request(
          MCP,
          {
            method: 'POST',
            headers: {
              host: `localhost:${port}`,
              'content-type': 'application/json',
              accept: 'application/json, text/event-stream',
              authorization: `Bearer ${agent}`
            },
            body: JSON.stringify({
              jsonrpc: '2.0',
              id: 1,
              method: 'tools/call',
              params: {
                name: 'experiment_open',
                arguments: { name: 'Dialogue dash', suggestionId: 's-1' }
              }
            })
          },
          fromPeer('127.0.0.1')
        )
      )

      expect(opened.result.isError).toBe(true)
      expect(opened.result.content[0]?.text).toBe('The hub has no suggestion s-1.')
      db.close()
    })

    it('keeps the endpoint out of the OpenAPI document', async () => {
      const spec = (await (await call('/api/v1/openapi.json', token)).json()) as { paths: object }

      expect(Object.keys(spec.paths).filter((path) => path.includes('mcp'))).toEqual([])
    })

    it('does not open the endpoint to a Host it does not serve', async () => {
      const response = await withModule.request(
        MCP,
        { method: 'POST', headers: { host: 'evil.example:3000', authorization: `Bearer ${agent}` } },
        fromPeer('127.0.0.1')
      )

      expect(response.status).toBe(403)
    })

    it('refuses the agent token and the MCP endpoint on the local access', async () => {
      const response = await shell(local).request(
        MCP,
        {
          method: 'POST',
          headers: {
            host: `127.0.0.1:${local.port}`,
            authorization: `Bearer ${agent}`,
            'content-type': 'application/json',
            accept: 'application/json, text/event-stream'
          },
          body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list', params: {} })
        },
        fromPeer('127.0.0.1')
      )

      expect(response.status).toBe(401)
    })
  })

  describe('the agent activity', () => {
    /** The agent's token, as above. */
    const agent = createHmac('sha256', token).update('agent:observability').digest('hex')
    /** One MCP `tools/list` request with `bearer` (none when undefined), counting into `calls`. */
    const listTools = (bearer: string | undefined) => {
      const calls: number[] = []
      const app = shell(trusted, { onMcpRequest: () => calls.push(1) })
      return {
        calls,
        send: () =>
          app.request(
            '/api/v1/observability/mcp',
            {
              method: 'POST',
              headers: {
                host: `localhost:${port}`,
                'content-type': 'application/json',
                accept: 'application/json, text/event-stream',
                ...(bearer === undefined ? {} : { authorization: `Bearer ${bearer}` })
              },
              body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list', params: {} })
            },
            fromPeer('127.0.0.1')
          )
      }
    }

    it('counts an authenticated MCP request, with the agent token or the hub token', async () => {
      for (const bearer of [agent, token]) {
        const { calls, send } = listTools(bearer)

        expect((await send()).status).toBe(200)

        expect(calls).toHaveLength(1)
      }
    })

    it('does not count a request with no token or a wrong one', async () => {
      for (const bearer of [undefined, 'f'.repeat(64)]) {
        const { calls, send } = listTools(bearer)

        expect((await send()).status).toBe(401)

        expect(calls).toHaveLength(0)
      }
    })
  })
})
