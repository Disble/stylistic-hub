import { z } from '@hono/zod-openapi'
import {
  createMcpHandler,
  McpServer,
  type StandardSchemaWithJSON,
  type ToolCallback
} from '@modelcontextprotocol/server'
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
 * Given the experiments service and canvas, it also offers the experiment tools while its `enabled` switch is on:
 * those that read (including `test_record`, a test's whole record or one long text of one of its steps), those that
 * open, set the question of, plan or repeat, and those of the canvas. None starts a test: that is the hub's own route.
 * The switch is read for each request, as each builds its own server.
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
    const registerQueryTool = <S extends StandardSchemaWithJSON>(
      name: 'totals' | 'breakdown' | 'series' | 'analyses' | 'requests' | 'suggestions',
      inputSchema: S,
      run: (input: StandardSchemaWithJSON.InferOutput<S>) => Promise<unknown>
    ): void => {
      const callback = (input: StandardSchemaWithJSON.InferOutput<S>) => answered(run(input))
      server.registerTool(
        name,
        { description: MCP_TOOL_DESCRIPTIONS[name], inputSchema, annotations: readOnly },
        callback as ToolCallback<S>
      )
    }
    registerQueryTool('totals', routes.totals.request.query, reads.totals)
    registerQueryTool('breakdown', routes.breakdown.request.query, reads.breakdown)
    registerQueryTool('series', routes.series.request.query, reads.series)
    registerQueryTool('analyses', routes.analyses.request.query, reads.analyses)
    registerQueryTool('requests', routes.requests.request.query, reads.requests)
    registerQueryTool('suggestions', routes.suggestions.request.query, reads.suggestions)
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
