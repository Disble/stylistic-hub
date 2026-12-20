import type { CallToolResult, McpServer } from '@modelcontextprotocol/server'
import type { CanvasService } from '../../experiments/canvas'
import type { ExperimentsService } from '../../experiments/experiments-service'
import type { RecordedAnalysisDetail } from '../../ports/observability-reader'
import { EXPERIMENT_INPUTS, EXPERIMENT_TOOL_DESCRIPTIONS } from './mcp.constants'
import type { LongText, ShortAnalysis } from './mcp.types'

/**
 * What a tool answers: the read's answer as text, by default its JSON as the route of the same name gives it. A
 * read that throws answers a tool error with what it threw.
 */
export async function answered<T>(
  read: Promise<T>,
  format: (value: T) => string = (value) => JSON.stringify(value)
): Promise<CallToolResult> {
  try {
    return { content: [{ type: 'text', text: format(await read) }] }
  } catch (error) {
    return {
      isError: true,
      content: [{ type: 'text', text: error instanceof Error ? error.message : String(error) }]
    }
  }
}

/**
 * An analysis with the length of each step's system prompt, input and output in place of the text: in full, one
 * analysis of one part is some 260,000 characters, more than an agent takes from a tool (measured in Claude Code).
 * The `text` tool answers each of them.
 */
export function withTextLengths(detail: RecordedAnalysisDetail): ShortAnalysis {
  return {
    ...detail,
    spans: detail.spans.map(({ system, input, output, ...span }) => ({
      ...span,
      textLengths: { system: system?.length ?? 0, input: input?.length ?? 0, output: output?.length ?? 0 }
    }))
  }
}

/** One long text of one step of an analysis, as it was; throws when the analysis has no step of that id. */
export function textOf(detail: RecordedAnalysisDetail, spanId: string, text: LongText): string {
  const step = detail.spans.find((span) => span.id === spanId)
  if (!step) throw new Error(`No step ${spanId} in this analysis.`)
  return step[text] ?? ''
}

/**
 * The tools of the experiments, each calling the operation of the service of the same name. The two that only
 * read say so; the three that open, plan or repeat carry no read-only hint, so an agent's client asks its user
 * before calling them. The canvas adds one read and three that place, change and remove a card. None starts a test: only the user does, in the hub, so only the hub can spend.
 */
export function registerExperimentTools(
  server: McpServer,
  experiments: Pick<ExperimentsService, 'list' | 'get' | 'open' | 'plan' | 'repeat'>,
  canvas: Pick<CanvasService, 'cards' | 'place' | 'change' | 'remove'>
): void {
  const readOnly = { readOnlyHint: true } as const
  const described = EXPERIMENT_TOOL_DESCRIPTIONS
  server.registerTool('experiments', { description: described.experiments, annotations: readOnly }, () =>
    answered(experiments.list())
  )
  server.registerTool(
    'experiment',
    { description: described.experiment, inputSchema: EXPERIMENT_INPUTS.experiment, annotations: readOnly },
    ({ id }) => answered(experiments.get(id))
  )
  server.registerTool(
    'experiment_open',
    { description: described.experiment_open, inputSchema: EXPERIMENT_INPUTS.open },
    (input) => answered(experiments.open(input))
  )
  server.registerTool(
    'test_plan',
    { description: described.test_plan, inputSchema: EXPERIMENT_INPUTS.plan },
    (input) => answered(experiments.plan(input))
  )
  server.registerTool(
    'test_repeat',
    { description: described.test_repeat, inputSchema: EXPERIMENT_INPUTS.test },
    ({ testId }) => answered(experiments.repeat(testId))
  )
  server.registerTool(
    'canvas',
    { description: described.canvas, inputSchema: EXPERIMENT_INPUTS.canvas, annotations: readOnly },
    ({ experimentId }) => answered(canvas.cards(experimentId))
  )
  server.registerTool(
    'canvas_place',
    { description: described.canvas_place, inputSchema: EXPERIMENT_INPUTS.place },
    (input) => answered(canvas.place(input))
  )
  server.registerTool(
    'canvas_change',
    { description: described.canvas_change, inputSchema: EXPERIMENT_INPUTS.change },
    (input) => answered(canvas.change(input))
  )
  server.registerTool(
    'canvas_remove',
    { description: described.canvas_remove, inputSchema: EXPERIMENT_INPUTS.card },
    ({ cardId }) => answered(canvas.remove(cardId).then(() => ({ removed: cardId })))
  )
}
