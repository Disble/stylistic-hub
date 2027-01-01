import {
  createAssistantMessageEventStream,
  fauxAssistantMessage,
  fauxToolCall,
  getCurrentTools
} from '@earendil-works/pi-ai'
import type { Api, AssistantMessage, Context, Model, ProviderStreamOptions } from '@earendil-works/pi-ai'
import { describe, expect, it, vi } from 'vitest'
import { z } from 'zod'
import type { LlmTool } from '../../../ports/llm'
import { createPiLlm } from './pi-llm'
import { MAX_TOOL_ROUNDS } from './pi-llm.constants'
import type { StreamFn } from './pi-llm.types'

/** A model of the given API; only the fields the adapter reads matter. */
function modelOf(api: string): Model<Api> {
  return { id: 'm', name: 'M', api, provider: 'p' } as unknown as Model<Api>
}

/** A response that plays `message`, as Pi's stream does. */
function playing(message: AssistantMessage) {
  const response = createAssistantMessageEventStream()
  response.push({ type: 'done', reason: 'stop', message })
  return response
}

describe('createPiLlm, tool round bound', () => {
  it('stops offering caller tools at the named bound and still asks for the final answer', async () => {
    const contexts: Context[] = []
    const options: (ProviderStreamOptions | undefined)[] = []
    const stream = vi.fn<StreamFn>((_model, context, streamOptions) => {
      contexts.push(context)
      options.push(streamOptions)
      const offered = getCurrentTools(context.messages).some((tool) => tool.name === 'lookup')
      const message = offered
        ? fauxAssistantMessage(fauxToolCall('lookup', {}), { stopReason: 'toolUse' })
        : fauxAssistantMessage(fauxToolCall('submit', { answer: 'Final.' }), { stopReason: 'toolUse' })
      return playing(message)
    })
    const run = vi.fn(async () => undefined)
    const tool: LlmTool = {
      name: 'lookup',
      description: 'Looks a term up.',
      input: z.object({}),
      run
    }
    const llm = createPiLlm({ stream, getModel: async () => modelOf('anthropic-messages') })

    const result = await llm.callWithTools({
      system: 'You are an editor.',
      prompt: 'Check this text.',
      schema: z.object({ answer: z.string() }),
      tools: [tool]
    })

    expect(result.answer).toEqual({ answer: 'Final.' })
    expect(result.toolCalls).toHaveLength(MAX_TOOL_ROUNDS)
    expect(run).toHaveBeenCalledTimes(MAX_TOOL_ROUNDS)
    expect(contexts).toHaveLength(MAX_TOOL_ROUNDS + 1)
    const final = contexts.at(-1)
    expect(final && getCurrentTools(final.messages).map((declared) => declared.name)).toEqual(['submit'])
    expect(options.at(-1)).toMatchObject({ toolChoice: { type: 'tool', name: 'submit' } })
    expect(options[0]).not.toHaveProperty('toolChoice')
  })

  it('still bounds rounds when submit comes with caller tools each turn and ends with a forced answer', async () => {
    const contexts: Context[] = []
    const stream = vi.fn<StreamFn>((_model, context) => {
      contexts.push(context)
      const offered = getCurrentTools(context.messages).some((tool) => tool.name === 'lookup')
      const message = offered
        ? fauxAssistantMessage([fauxToolCall('lookup', {}), fauxToolCall('submit', { answer: 'Antes.' })], {
            stopReason: 'toolUse'
          })
        : fauxAssistantMessage(fauxToolCall('submit', { answer: 'Final.' }), { stopReason: 'toolUse' })
      return playing(message)
    })
    const tool: LlmTool = {
      name: 'lookup',
      description: 'Looks a term up.',
      input: z.object({}),
      run: async () => undefined
    }
    const llm = createPiLlm({ stream, getModel: async () => modelOf('anthropic-messages') })

    const result = await llm.callWithTools({
      system: 'You are an editor.',
      prompt: 'Check this text.',
      schema: z.object({ answer: z.string() }),
      tools: [tool]
    })

    expect(result.answer).toEqual({ answer: 'Final.' })
    expect(result.toolCalls).toHaveLength(MAX_TOOL_ROUNDS)
    expect(contexts).toHaveLength(MAX_TOOL_ROUNDS + 1)
  })
})
