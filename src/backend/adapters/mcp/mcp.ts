import { createMcpHandler, McpServer } from '@modelcontextprotocol/server'
import type { ObservabilityService } from '../../observability/observability-service'
import { observabilityReads, observabilityRoutes as routes } from '../http/api-v1'
import { MCP_SERVER_INFO, MCP_TOOL_DESCRIPTIONS } from './mcp.constants'
import { answered } from './mcp.helpers'

/**
 * The MCP endpoint of the record: one read-only tool per read of `observability`, each taking the query of the
 * route of the same name (its schema, imported) and answering the route's JSON as text. Stateless: every
 * request gets its own server, so there are no sessions to keep; authentication is the app's, in front of it.
 */
export function createObservabilityMcp(
  observability: ObservabilityService
): (request: Request) => Promise<Response> {
  const reads = observabilityReads({ observability })
  const readOnly = { readOnlyHint: true } as const

  const handler = createMcpHandler(() => {
    const server = new McpServer(MCP_SERVER_INFO)
    server.registerTool(
      'totals',
      {
        description: MCP_TOOL_DESCRIPTIONS.totals,
        inputSchema: routes.totals.request.query,
        annotations: readOnly
      },
      (query) => answered(reads.totals(query))
    )
    server.registerTool(
      'breakdown',
      {
        description: MCP_TOOL_DESCRIPTIONS.breakdown,
        inputSchema: routes.breakdown.request.query,
        annotations: readOnly
      },
      (query) => answered(reads.breakdown(query))
    )
    server.registerTool(
      'series',
      {
        description: MCP_TOOL_DESCRIPTIONS.series,
        inputSchema: routes.series.request.query,
        annotations: readOnly
      },
      (query) => answered(reads.series(query))
    )
    server.registerTool(
      'analyses',
      {
        description: MCP_TOOL_DESCRIPTIONS.analyses,
        inputSchema: routes.analyses.request.query,
        annotations: readOnly
      },
      (query) => answered(reads.analyses(query))
    )
    server.registerTool(
      'requests',
      {
        description: MCP_TOOL_DESCRIPTIONS.requests,
        inputSchema: routes.requests.request.query,
        annotations: readOnly
      },
      (query) => answered(reads.requests(query))
    )
    server.registerTool(
      'suggestions',
      {
        description: MCP_TOOL_DESCRIPTIONS.suggestions,
        inputSchema: routes.suggestions.request.query,
        annotations: readOnly
      },
      (query) => answered(reads.suggestions(query))
    )
    server.registerTool(
      'analysis',
      {
        description: MCP_TOOL_DESCRIPTIONS.analysis,
        inputSchema: routes.analysis.request.params,
        annotations: readOnly
      },
      ({ analysisId }) => answered(reads.analysis(analysisId))
    )
    return server
  })

  return (request) => handler.fetch(request)
}
