import type {
  CallToolResult,
  McpServer,
  StandardSchemaWithJSON,
  ToolCallback
} from '@modelcontextprotocol/server'
import type { CanvasService } from '../../experiments/canvas'
import type { ExperimentsService, PlanInput } from '../../experiments/experiments-service'
import type { RecordedAnalysisDetail, RecordedSpan } from '../../ports/observability-reader'
import { EXPERIMENT_INPUTS, EXPERIMENT_TOOL_DESCRIPTIONS, MCP_TOOL_DESCRIPTIONS } from './mcp.constants'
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

/** A step whose long texts are replaced by their lengths in characters. */
type ShortSpan = Omit<RecordedSpan, LongText> & { textLengths: Record<LongText, number> }

/**
 * An analysis with the length of each step's system prompt, input and output in place of the text: in full, one
 * analysis of one part is some 260,000 characters, more than an agent takes from a tool (measured in Claude Code).
 * The `text` tool answers each of them.
 */
export function withTextLengths<T extends RecordedAnalysisDetail>(
  detail: T
): Omit<T, 'spans'> & { spans: ShortSpan[] } {
  return {
    ...detail,
    spans: detail.spans.map(({ system, input, output, ...span }) => ({
      ...span,
      textLengths: { system: system?.length ?? 0, input: input?.length ?? 0, output: output?.length ?? 0 }
    }))
  } as Omit<T, 'spans'> & { spans: ShortSpan[] }
}

/** One test's record with lengths in place of its long texts, in the shape `analysis` answers a recorded analysis. */
function testRecordOf(detail: RecordedAnalysisDetail): ShortAnalysis & { status: null; documentTitle: null } {
  return withTextLengths({ ...detail, status: null, documentTitle: null })
}

/** One long text of one step of an analysis, as it was; throws when the analysis has no step of that id. */
export function textOf(
  detail: RecordedAnalysisDetail,
  spanId: string,
  text: LongText,
  where = 'this analysis'
): string {
  const step = detail.spans.find((span) => span.id === spanId)
  if (!step) throw new Error(`No step ${spanId} in ${where}.`)
  return step[text] ?? ''
}

/**
 * The recorded text of a model step that belongs to no analysis, read by its step id alone: the experiments service's
 * read, only while the experiments switch is on. Without that switch, or for a step the service refuses (one of an
 * analysis, one outside those a test can send again, one whose pictures the record does not keep), it answers a tool
 * error and reads nothing. Reading a text spends nothing and does not mean the step can be sent again.
 */
export function stepTextOf(
  experiments: { service: Pick<ExperimentsService, 'recordedStepText'>; enabled: () => boolean } | undefined,
  spanId: string,
  text: LongText
): Promise<string> {
  if (experiments === undefined || !experiments.enabled())
    return Promise.reject(
      new Error(
        `Reading step ${spanId} by its step id alone needs the experiments switch, which is off (Settings → Developer). Give its analysisId instead.`
      )
    )
  return experiments.service.recordedStepText(spanId, text)
}

/**
 * The plan a checked `test_plan` call asks for: one recorded model step sent again, or parts of a recorded analysis.
 * The schema already refused a call that mixes the two, and each kind of edit without the pass it needs.
 */
function planOf(input: StandardSchemaWithJSON.InferOutput<typeof EXPERIMENT_INPUTS.plan>): PlanInput {
  const base = {
    experimentId: input.experimentId,
    ...(input.expects === undefined ? {} : { expects: input.expects })
  }
  if (input.spanId !== undefined) {
    const edits = input.edits?.map(({ old, new: text }) => ({ old, new: text }))
    return { ...base, spanId: input.spanId, ...(edits && { edits }) }
  }
  const edits = input.edits?.map(({ pass, old, new: text }) => ({ pass: pass!, old, new: text }))
  return {
    ...base,
    analysisId: input.analysisId!,
    parts: input.parts!,
    ...(edits && { edits }),
    ...(input.watchedSuggestionId && { watchedSuggestionId: input.watchedSuggestionId })
  }
}

/** Registers a tool whose answer is the read's JSON as text, with the metadata the caller gives. */
function registerToolWith<S extends StandardSchemaWithJSON>(
  server: McpServer,
  name: string,
  description: string,
  inputSchema: S,
  run: (input: StandardSchemaWithJSON.InferOutput<S>) => Promise<unknown>,
  annotations?: { readOnlyHint: true }
): void {
  // The SDK types the callback by the schema it is given; for a schema this function is generic over, TypeScript
  // cannot resolve that type, so the callback is asserted to it: it takes exactly the schema's output.
  const call = (input: StandardSchemaWithJSON.InferOutput<S>) => answered(run(input))
  server.registerTool(
    name,
    { description, inputSchema, ...(annotations ? { annotations } : {}) },
    call as ToolCallback<S>
  )
}

/**
 * Registers a read-only tool that answers the read's JSON as text; `annotations` tells an agent's client that it
 * changes nothing.
 */
export const registerRead = <S extends StandardSchemaWithJSON>(
  server: McpServer,
  name: keyof typeof MCP_TOOL_DESCRIPTIONS,
  inputSchema: S,
  read: (input: StandardSchemaWithJSON.InferOutput<S>) => Promise<unknown>
): void =>
  registerToolWith(server, name, MCP_TOOL_DESCRIPTIONS[name], inputSchema, read, { readOnlyHint: true })

/**
 * Registers a tool that changes something with the whole of its checked input: no read-only hint, so an agent's client
 * asks its user before calling it.
 */
function registerWrite<S extends StandardSchemaWithJSON>(
  server: McpServer,
  name: keyof typeof EXPERIMENT_TOOL_DESCRIPTIONS,
  inputSchema: S,
  run: (input: StandardSchemaWithJSON.InferOutput<S>) => Promise<unknown>
): void {
  registerToolWith(server, name, EXPERIMENT_TOOL_DESCRIPTIONS[name], inputSchema, run)
}

/**
 * The tools of the experiments, each calling the operation of the service of the same name: first the three that only
 * read, which say so, then those that open, set the question, plan or repeat, and place, change and remove a card, with
 * no read-only hint, so an agent's client asks its user before calling them. None starts a test: only the user does, in
 * the hub, so only the hub can spend.
 */
export function registerExperimentTools(
  server: McpServer,
  experiments: Pick<
    ExperimentsService,
    'list' | 'get' | 'record' | 'open' | 'setQuestion' | 'plan' | 'repeat'
  >,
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
    'test_record',
    { description: described.test_record, inputSchema: EXPERIMENT_INPUTS.testRecord, annotations: readOnly },
    ({ testId, spanId, text }) => {
      if (spanId === undefined || text === undefined)
        return answered(experiments.record(testId).then(testRecordOf))
      return answered(experiments.record(testId), (detail) => textOf(detail, spanId, text, `test ${testId}`))
    }
  )
  server.registerTool(
    'canvas',
    { description: described.canvas, inputSchema: EXPERIMENT_INPUTS.canvas, annotations: readOnly },
    ({ experimentId }) => answered(canvas.cards(experimentId))
  )
  registerWrite(server, 'experiment_open', EXPERIMENT_INPUTS.open, (input) => experiments.open(input))
  registerWrite(server, 'experiment_question', EXPERIMENT_INPUTS.question, (input) =>
    experiments.setQuestion(input)
  )
  registerWrite(server, 'test_plan', EXPERIMENT_INPUTS.plan, (input) => experiments.plan(planOf(input)))
  registerWrite(server, 'canvas_place', EXPERIMENT_INPUTS.place, (input) => canvas.place(input))
  registerWrite(server, 'canvas_change', EXPERIMENT_INPUTS.change, (input) => canvas.change(input))
  server.registerTool(
    'test_repeat',
    { description: described.test_repeat, inputSchema: EXPERIMENT_INPUTS.test },
    ({ testId }) => answered(experiments.repeat(testId))
  )
  server.registerTool(
    'canvas_remove',
    { description: described.canvas_remove, inputSchema: EXPERIMENT_INPUTS.card },
    ({ cardId }) => answered(canvas.remove(cardId).then(() => ({ removed: cardId })))
  )
}
