import { createAssistantMessageEventStream, toToolDeclaration } from '@earendil-works/pi-ai'
import type {
  AssistantMessage,
  AssistantMessageEventStream,
  SystemMessage,
  ToolCall
} from '@earendil-works/pi-ai'
import type {
  AgentContext,
  AgentEvent,
  AgentLoopTurnUpdate,
  AgentMessage,
  AgentTool,
  AgentToolResult,
  AgentTurnContext,
  AgentTurnDecision
} from '@earendil-works/pi-agent-core'
import { randomUUID } from 'node:crypto'
import { z, type ZodType } from 'zod'
import type { LlmTool, LlmToolCall, ToolCallInput } from '../../../../ports/llm'
import type { Span } from '../../../../ports/recorder'
import { FINAL_ANSWER_INSTRUCTION, MAX_TOOL_ROUNDS, SUBMIT } from '../pi-llm.constants'
import { parametersOf, parseSubmitted, systemPromptOf, userContent } from '../pi-llm.helpers'
import type { AgentRunState, ToolCallTracker, ToolStart, TrackedToolEnd } from './agent.types'

/** The text a tool returns to the model: strings as they are, anything else as JSON. */
function outputText(output: unknown): string {
  if (typeof output === 'string') return output
  return JSON.stringify(output ?? null)
}

/** The JSON text recorded for a span field. */
function spanText(value: unknown): string {
  return JSON.stringify(value ?? null)
}

/** A failed tool result, with its message for the model. */
function errorResult(message: string): AgentToolResult<unknown> {
  return { content: [{ type: 'text', text: message }], details: {}, isError: true }
}

/** The error text a failed tool result carries for the model. */
function errorText(result: unknown): string {
  const content = (result as { content: readonly { text: string }[] }).content
  return content.map((block) => block.text).join('\n')
}

/** One caller tool as Pi's agent loop runs it. */
function agentToolOf(tool: LlmTool): AgentTool {
  return {
    name: tool.name,
    label: tool.name,
    description: tool.description,
    parameters: parametersOf(tool.input),
    execute: async (_callId, args, signal) => {
      const parsed = tool.input.safeParse(args)
      if (!parsed.success) {
        return errorResult(`Invalid input for tool "${tool.name}": ${z.prettifyError(parsed.error)}`)
      }
      try {
        const output = await tool.run(parsed.data, signal)
        return { content: [{ type: 'text', text: outputText(output) }], details: output }
      } catch (error) {
        return errorResult(error instanceof Error ? error.message : String(error))
      }
    }
  }
}

/** The submit tool that carries the final answer, whose parameters are the caller's schema. */
export function submitToolOf<T>(schema: ZodType<T>): AgentTool {
  return {
    name: SUBMIT,
    label: SUBMIT,
    description: 'Submit your final answer. Call this exactly once when you are done.',
    parameters: parametersOf(schema),
    execute: async (_callId, args) => ({
      content: [{ type: 'text', text: 'Your final answer was received.' }],
      details: args
    })
  }
}

/** One local span for a tool call: its input and its output or error, under the call's step and trace. */
function localToolSpan<T>(input: ToolCallInput<T>, call: LlmToolCall, startedAt: Date, endedAt: Date): Span {
  return {
    id: randomUUID(),
    analysisId: input.trace?.analysisId ?? null,
    chunkId: input.trace?.chunkId ?? null,
    part: input.trace?.part ?? null,
    documentKey: input.trace?.documentKey ?? null,
    step: input.step ?? null,
    kind: 'local',
    startedAt: startedAt.toISOString(),
    endedAt: endedAt.toISOString(),
    input: spanText(call.input),
    output: call.outcome === 'ok' ? spanText(call.output) : null,
    error: call.outcome === 'error' ? (call.error ?? 'Tool failed') : null
  }
}

/** A Pi event stream that ends with `message`, so the agent loop can consume an already-read response. */
export function streamOfMessage(message: AssistantMessage): AssistantMessageEventStream {
  const response = createAssistantMessageEventStream()
  if (message.stopReason === 'error' || message.stopReason === 'aborted') {
    response.push({ type: 'error', reason: message.stopReason, error: message })
  } else {
    response.push({ type: 'done', reason: 'stop', message })
  }
  return response
}

/** A tracker for the caller tool calls of one run. */
export function createToolCallTracker(): ToolCallTracker {
  return { starts: new Map(), nextSeq: 0 }
}

/** Notes the start of one caller tool call; submit and other events are ignored. */
export function trackToolStart(tracker: ToolCallTracker, event: AgentEvent): void {
  if (event.type !== 'tool_execution_start' || event.toolName === SUBMIT) return
  tracker.starts.set(event.toolCallId, {
    seq: tracker.nextSeq++,
    input: event.args,
    startedAt: new Date()
  })
}

/** Tool result details as the caller tool returned them. */
function detailsOf(result: unknown): unknown {
  return (result as { details?: unknown }).details
}

/** The elapsed time of one tool call: Pi's measured duration when it has one. */
function durationMsOf(started: ToolStart, endedAt: Date, durationMs: number | undefined): number {
  if (durationMs !== undefined) return durationMs
  return Math.max(0, endedAt.getTime() - started.startedAt.getTime())
}

/** The recorded outcome of one finished caller tool call. */
function toolCallOf(
  name: string,
  result: unknown,
  isError: boolean,
  started: ToolStart,
  endedAt: Date,
  durationMs: number | undefined
): LlmToolCall {
  const base = { name, input: started.input, durationMs: durationMsOf(started, endedAt, durationMs) }
  if (isError) return { ...base, outcome: 'error', error: errorText(result) }
  return { ...base, outcome: 'ok', output: detailsOf(result) }
}

/** Records one finished caller tool call when its event is a caller tool end. */
export function trackToolEnd<T>(
  tracker: ToolCallTracker,
  event: AgentEvent,
  input: ToolCallInput<T>
): TrackedToolEnd | undefined {
  if (event.type !== 'tool_execution_end' || event.toolName === SUBMIT) return undefined
  const tracked = tracker.starts.get(event.toolCallId)
  const started: ToolStart = tracked ?? { seq: tracker.nextSeq++, input: {}, startedAt: new Date() }
  const endedAt = new Date()
  const call = toolCallOf(event.toolName, event.result, event.isError, started, endedAt, event.durationMs)
  return {
    seq: started.seq,
    call,
    span: localToolSpan(input, call, started.startedAt, endedAt)
  }
}

/** The submit tool call of one assistant message, when it made one. */
function submitCallOf(message: AssistantMessage): ToolCall | undefined {
  return message.content.find(
    (block): block is ToolCall => block.type === 'toolCall' && block.name === SUBMIT
  )
}

/** Stores the submit call's schema-checked answer or its error and ends the run. */
function applySubmit<T>(state: AgentRunState<T>, schema: ZodType<T>, call: ToolCall): AgentTurnDecision {
  try {
    state.final = { value: parseSubmitted(schema, call.arguments) }
  } catch (error) {
    state.finalError = error
  }
  return { action: 'end' }
}

/** Whether a response failed or was aborted. */
function isStopped(message: AssistantMessage): boolean {
  return message.stopReason === 'error' || message.stopReason === 'aborted'
}

/** Whether the turn called any caller tool besides submit. */
function calledCallerTools(message: AssistantMessage): boolean {
  return message.content.some((block) => block.type === 'toolCall' && block.name !== SUBMIT)
}

/** Decides whether the loop continues after a turn with tool calls or has nothing more to ask. */
function continueAfter<T>(state: AgentRunState<T>, message: AssistantMessage): AgentTurnDecision | undefined {
  const calledTools = message.content.some((block) => block.type === 'toolCall')
  if (calledTools) {
    state.toolRounds += 1
    if (state.toolRounds >= MAX_TOOL_ROUNDS) state.finalizing = true
    return undefined
  }
  state.finalizing = true
  return { action: 'continue' }
}

/** The decision after one completed turn: stop on submit or failure, otherwise continue or ask for the final answer. */
export function agentTurnDecision<T>(
  state: AgentRunState<T>,
  schema: ZodType<T>,
  turn: AgentTurnContext,
  turnSignal: AbortSignal | undefined
): AgentTurnDecision | undefined {
  state.lastAssistant = turn.message
  if (turnSignal?.aborted) return { action: 'end' }
  const stopped = isStopped(turn.message)
  const withCallerTools = calledCallerTools(turn.message)
  const submit = submitCallOf(turn.message)
  if (!stopped && submit && (!withCallerTools || state.finalizing)) {
    return applySubmit(state, schema, submit)
  }
  if (stopped || turn.message.stopReason === 'length' || state.finalizing) return { action: 'end' }
  return continueAfter(state, turn.message)
}

/** The update before the next request that withdraws the caller tools and asks for the final answer once. */
export function agentNextTurn<T>(
  state: AgentRunState<T>,
  turn: AgentTurnContext,
  submit: AgentTool
): AgentLoopTurnUpdate | undefined {
  if (!state.finalizing) return undefined
  return {
    context: { ...turn.context, tools: [submit] },
    messages: [{ role: 'user', content: FINAL_ANSWER_INSTRUCTION, timestamp: Date.now() }]
  }
}

/** The first context and prompt of one tool-enabled call, with the submit tool among its declarations. */
export function agentStart<T>(
  input: ToolCallInput<T>,
  submit: AgentTool
): { context: AgentContext; prompts: AgentMessage[] } {
  const tools = [...input.tools.map(agentToolOf), submit]
  const system: SystemMessage = {
    role: 'system',
    content: systemPromptOf(input.system),
    toolsAdded: tools.map(toToolDeclaration),
    timestamp: 0
  }
  return {
    context: { messages: [system], tools },
    prompts: [{ role: 'user', content: userContent(input.prompt, input.images), timestamp: Date.now() }]
  }
}

/** The error that ends a call that produced no validated final answer. */
export function agentFailureOf<T>(
  input: ToolCallInput<T>,
  model: { provider: string; id: string },
  state: AgentRunState<T>,
  timeout: AbortSignal,
  timeoutMs: number
): Error {
  if (input.signal?.aborted) return new Error('The model request failed: aborted')
  if (timeout.aborted)
    return new Error(`${model.provider}/${model.id} did not answer within ${timeoutMs / 1000} s`)
  const last = state.lastAssistant
  if (last && isStopped(last)) {
    return new Error(`The model request failed: ${last.errorMessage ?? last.stopReason}`)
  }
  return new Error(
    `${model.provider}/${model.id} did not call ${SUBMIT} (stop reason: ${last?.stopReason ?? 'none'})`
  )
}
