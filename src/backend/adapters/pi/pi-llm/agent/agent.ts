import type {
  Api,
  AssistantMessageEventStream,
  Message,
  Model,
  SimpleStreamOptions,
  TranscriptContext
} from '@earendil-works/pi-ai'
import { runAgentLoop } from '@earendil-works/pi-agent-core'
import type { AgentEvent, AgentLoopConfig } from '@earendil-works/pi-agent-core'
import { randomUUID } from 'node:crypto'
import type { LlmToolCall, ToolCallInput, ToolCallResult } from '../../../../ports/llm'
import { SUBMIT } from '../pi-llm.constants'
import {
  agentFailureOf,
  agentNextTurn,
  agentStart,
  agentTurnDecision,
  createToolCallTracker,
  streamOfMessage,
  submitToolOf,
  trackToolEnd,
  trackToolStart
} from './agent.helpers'
import type { AgentRunState, ToolAgentDeps } from './agent.types'

/**
 * Runs one call where the model may use the caller's tools, using Pi's agent loop for the turns, the tool
 * validation and the abort handling. Every caller tool call is recorded as a local span and returned; after
 * the named tool-round bound the caller's tools are withdrawn and the model is forced to submit the answer.
 */
export async function runToolAgent<T>(
  input: ToolCallInput<T>,
  deps: ToolAgentDeps
): Promise<ToolCallResult<T>> {
  const { model, signal, timeout, timeoutMs, recorder, request } = deps
  if (input.signal?.aborted) throw new Error('The model request failed: aborted')

  const submit = submitToolOf(input.schema)
  const { context, prompts } = agentStart(input, submit)
  const state: AgentRunState<T> = {
    finalizing: false,
    final: undefined,
    finalError: undefined,
    lastAssistant: undefined,
    toolRounds: 0
  }
  const tracker = createToolCallTracker()
  const toolCalls: { seq: number; call: LlmToolCall }[] = []

  const emit = async (event: AgentEvent): Promise<void> => {
    trackToolStart(tracker, event)
    if (event.type === 'tool_execution_start' && event.toolName !== SUBMIT) {
      input.onStepProgress?.({
        type: 'tool-start',
        id: event.toolCallId,
        name: event.toolName,
        input: event.args
      })
    }
    const ended = trackToolEnd(tracker, event, input)
    if (!ended) return
    if (event.type === 'tool_execution_end') {
      input.onStepProgress?.({
        type: 'tool-end',
        id: event.toolCallId,
        name: ended.call.name,
        outcome: ended.call.outcome,
        ...(ended.call.outcome === 'ok' ? { output: ended.call.output } : {})
      })
    }
    toolCalls.push({ seq: ended.seq, call: ended.call })
    await recorder?.recordSpan(ended.span)
  }

  const config: AgentLoopConfig = {
    model,
    ...(input.temperature === undefined ? {} : { temperature: input.temperature }),
    sessionId: randomUUID(),
    toolExecution: 'sequential',
    convertToLlm: (messages) =>
      messages.filter(
        (message): message is Message =>
          message.role === 'system' ||
          message.role === 'user' ||
          message.role === 'assistant' ||
          message.role === 'toolResult'
      ),
    finishTurn: (turn, turnSignal) => agentTurnDecision(state, input.schema, turn, turnSignal),
    prepareNextTurn: (turn) => agentNextTurn(state, turn, submit)
  }

  const streamFn = async (
    _model: Model<Api>,
    agentContext: TranscriptContext,
    options?: SimpleStreamOptions
  ): Promise<AssistantMessageEventStream> => {
    const message = await request(agentContext, options ?? {}, state.finalizing)
    return streamOfMessage(message)
  }

  await runAgentLoop(prompts, context, config, emit, signal, streamFn)

  if (state.finalError) throw state.finalError
  if (state.final) {
    return {
      answer: state.final.value,
      toolCalls: toolCalls.sort((a, b) => a.seq - b.seq).map(({ call }) => call)
    }
  }
  throw agentFailureOf(input, model, state, timeout, timeoutMs)
}
