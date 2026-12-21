import { z } from '@hono/zod-openapi'
import { createMcpHandler, McpServer } from '@modelcontextprotocol/server'
import type { CanvasService } from '../../experiments/canvas'
import type { ExperimentsService } from '../../experiments/experiments-service'
import type { ObservabilityService } from '../../observability/observability-service'
import { observabilityReads, observabilityRoutes as routes } from '../http/api-v1'
import { LONG_TEXTS, MCP_SERVER_INFO, MCP_TOOL_DESCRIPTIONS } from './mcp.constants'
import { answered, registerExperimentTools, stepTextOf, textOf, withTextLengths } from './mcp.helpers'

/**
 * The MCP endpoint of the record: one read-only tool per read of `observability`, each taking the query of the
 * route of the same name (its schema, imported) and answering the route's JSON as text; `analysis` leaves the long
 * texts of its steps out, and `text` answers one of them: of a step of an analysis by `analysisId` and `spanId`, or
 * while the experiments switch is on, by `spanId` alone of a model step that belongs to no analysis. Stateless: every
 * request gets its own server, so there are no sessions to keep; authentication is the app's, in front of it.
 * Given the experiments service and canvas, it also offers the experiment tools while its `enabled` switch is on: two that
 * read and four that open, set the question of or plan something, and four of the canvas. None starts a test: that is the hub's own route. The switch is read for each request, as each builds its own server.
 */
export function createObservabilityMcp(
  observability: ObservabilityService,
  experiments?: { service: ExperimentsService; canvas: CanvasService; enabled: () => boolean }
): (request: Request) => Promise<Response> {
  const reads = observabilityReads({ observability })
  const readOnly = { readOnlyHint: true } as const
  /** The arguments of `text`: a step of an analysis, or a step that belongs to no analysis by its id alone. */
  const textInput = routes.analysis.request.params.extend({
    analysisId: routes.analysis.request.params.shape.analysisId.optional(),
    spanId: z.string().min(1),
    text: z.enum(LONG_TEXTS)
  })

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
      ({ analysisId }) => answered(reads.analysis(analysisId).then(withTextLengths))
    )
    server.registerTool(
      'text',
      { description: MCP_TOOL_DESCRIPTIONS.text, inputSchema: textInput, annotations: readOnly },
      ({ analysisId, spanId, text }) =>
        analysisId === undefined
          ? answered(stepTextOf(experiments, spanId, text), (kept) => kept)
          : answered(reads.analysis(analysisId), (detail) => textOf(detail, spanId, text))
    )
    if (experiments?.enabled()) registerExperimentTools(server, experiments.service, experiments.canvas)
    return server
  })

  return (request) => handler.fetch(request)
}
