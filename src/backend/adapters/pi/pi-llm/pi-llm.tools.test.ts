import {
  createAssistantMessageEventStream,
  fauxAssistantMessage,
  fauxText,
  fauxToolCall,
  getCurrentSystemPrompt,
  getCurrentTools
} from '@earendil-works/pi-ai'
import type {
  Api,
  AssistantMessage,
  AssistantMessageEvent,
  Context,
  Model,
  ProviderStreamOptions
} from '@earendil-works/pi-ai'
import { describe, expect, it, vi } from 'vitest'
import { z } from 'zod'
import type { LlmProgress, LlmStepProgress, LlmTool } from '../../../ports/llm'
import { createPiLlm } from './pi-llm'
import type { StreamFn } from './pi-llm.types'

/** The answer shape the tests ask for. */
const schema = z.object({ answer: z.string().trim().min(1) })

/** A request with the given answer schema and tools. */
const request = { system: 'You are an editor.', prompt: 'Check this text.', schema, temperature: 0 }

/** A model of the given API; only the fields the adapter reads matter. */
function modelOf(api: string): Model<Api> {
  return { id: 'm', name: 'M', api, provider: 'p' } as unknown as Model<Api>
}

/** A response that plays `message`, as Pi's stream does. */
function playing(message: AssistantMessage) {
  const response = createAssistantMessageEventStream()
  if (message.stopReason === 'error' || message.stopReason === 'aborted') {
    response.push({ type: 'error', reason: message.stopReason, error: message })
  } else {
    response.push({ type: 'done', reason: 'stop', message })
  }
  return response
}

/** A model call with the given tool call, ending the turn for the agent loop. */
function calling(name: string, args: Record<string, string>) {
  return fauxAssistantMessage(fauxToolCall(name, args), { stopReason: 'toolUse' })
}

/** A `stream` that answers each request with the next scripted message and records what it received. */
function scripted(answers: AssistantMessage[]) {
  const calls: { model: Model<Api>; context: Context; options: ProviderStreamOptions | undefined }[] = []
  const stream = vi.fn<StreamFn>((model, context, options) => {
    const answer = answers[calls.length]
    calls.push({ model, context, options })
    if (!answer) throw new Error(`Unexpected model request ${calls.length}`)
    return playing(answer)
  })
  return { stream, calls }
}

/** A toy lookup tool that records its runs. */
function lookupTool(output: unknown = { found: 'uno' }) {
  const run = vi.fn(async () => output)
  const tool: LlmTool<{ term: string }> = {
    name: 'lookup',
    description: 'Looks a term up in the specialist source.',
    input: z.object({ term: z.string().min(1) }),
    run
  }
  return { tool, run }
}

describe('createPiLlm, tools', () => {
  it('runs a tool, returns the validated answer and the ordered tool calls that ran', async () => {
    const { tool, run } = lookupTool()
    const { stream, calls } = scripted([
      calling('lookup', { term: 'uno' }),
      calling('submit', { answer: '  Listo. ' })
    ])
    const llm = createPiLlm({ stream, getModel: async () => modelOf('anthropic-messages') })

    const result = await llm.callWithTools({ ...request, tools: [tool] })

    expect(result).toEqual({
      answer: { answer: 'Listo.' },
      toolCalls: [
        {
          name: 'lookup',
          input: { term: 'uno' },
          outcome: 'ok',
          output: { found: 'uno' },
          durationMs: expect.any(Number)
        }
      ]
    })
    expect(run).toHaveBeenCalledWith({ term: 'uno' }, expect.any(AbortSignal))
    expect(calls).toHaveLength(2)
    expect(calls[1]?.context.messages).toContainEqual(
      expect.objectContaining({
        role: 'toolResult',
        toolName: 'lookup',
        isError: false,
        content: [{ type: 'text', text: '{"found":"uno"}' }]
      })
    )
  })

  it('sends each tool as a declaration with its description and JSON Schema input', async () => {
    const { tool } = lookupTool()
    const { stream, calls } = scripted([calling('submit', { answer: 'Listo.' })])
    const llm = createPiLlm({ stream, getModel: async () => modelOf('anthropic-messages') })

    await llm.callWithTools({ ...request, tools: [tool] })

    const context = calls[0]?.context as Context
    expect(getCurrentSystemPrompt(context.messages)).toContain('You are an editor.')
    expect(getCurrentTools(context.messages)).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          name: 'lookup',
          description: 'Looks a term up in the specialist source.',
          parameters: expect.objectContaining({
            type: 'object',
            properties: { term: expect.objectContaining({ type: 'string' }) },
            required: ['term']
          })
        }),
        expect.objectContaining({ name: 'submit' })
      ])
    )
  })

  it('tells the model when a tool throws, keeps going and still returns the answer', async () => {
    const tool: LlmTool = {
      name: 'lookup',
      description: 'Looks a term up.',
      input: z.object({}),
      run: async () => {
        throw new Error('fuente caída')
      }
    }
    const { stream, calls } = scripted([calling('lookup', {}), calling('submit', { answer: 'Sin fuente.' })])
    const llm = createPiLlm({ stream, getModel: async () => modelOf('anthropic-messages') })

    const result = await llm.callWithTools({ ...request, tools: [tool] })

    expect(result.answer).toEqual({ answer: 'Sin fuente.' })
    expect(result.toolCalls).toEqual([
      expect.objectContaining({ name: 'lookup', outcome: 'error', error: 'fuente caída' })
    ])
    expect(calls).toHaveLength(2)
    expect(JSON.stringify(calls[1]?.context.messages)).toContain('fuente caída')
  })

  it('tells the model when a tool gets invalid input, keeps going and still returns the answer', async () => {
    const { tool, run } = lookupTool()
    const { stream, calls } = scripted([calling('lookup', {}), calling('submit', { answer: 'Listo.' })])
    const llm = createPiLlm({ stream, getModel: async () => modelOf('anthropic-messages') })

    const result = await llm.callWithTools({ ...request, tools: [tool] })

    expect(result.answer).toEqual({ answer: 'Listo.' })
    expect(run).not.toHaveBeenCalled()
    expect(result.toolCalls[0]).toMatchObject({ name: 'lookup', outcome: 'error' })
    expect(result.toolCalls[0]?.error).toMatch(/term|Validation failed/)
    expect(calls).toHaveLength(2)
    expect(JSON.stringify(calls[1]?.context.messages)).toMatch(/Validation failed|term/)
  })

  it('rejects a final answer that does not match the schema, as structuredCall does', async () => {
    const { tool } = lookupTool()
    const { stream } = scripted([calling('lookup', { term: 'uno' }), calling('submit', { answer: '' })])
    const llm = createPiLlm({ stream, getModel: async () => modelOf('anthropic-messages') })

    await expect(llm.callWithTools({ ...request, tools: [tool] })).rejects.toThrow(
      /does not match the schema/
    )
  })

  it('ends the whole call when the caller aborts during a tool, running no further tool or model request', async () => {
    const controller = new AbortController()
    const first = vi.fn(async () => {
      controller.abort()
      throw new Error('cancelado')
    })
    const second = vi.fn(async () => 'segundo')
    const tools: LlmTool[] = [
      { name: 'one', description: 'First.', input: z.object({}), run: first },
      { name: 'two', description: 'Second.', input: z.object({}), run: second }
    ]
    const message = fauxAssistantMessage([fauxToolCall('one', {}), fauxToolCall('two', {})], {
      stopReason: 'toolUse'
    })
    const { stream, calls } = scripted([message, calling('submit', { answer: 'Tarde.' })])
    const llm = createPiLlm({ stream, getModel: async () => modelOf('anthropic-messages') })

    await expect(llm.callWithTools({ ...request, tools, signal: controller.signal })).rejects.toThrow()

    expect(first).toHaveBeenCalledTimes(1)
    expect(second).not.toHaveBeenCalled()
    expect(calls).toHaveLength(1)
  })

  it('reports the provider error when the model request fails', async () => {
    const { tool } = lookupTool()
    const failure = fauxAssistantMessage([], { stopReason: 'error', errorMessage: 'rate limited' })
    const { stream } = scripted([failure])
    const llm = createPiLlm({ stream, getModel: async () => modelOf('anthropic-messages') })

    await expect(llm.callWithTools({ ...request, tools: [tool] })).rejects.toThrow(/rate limited/)
  })

  it('ignores a submit in the same turn as caller tools and answers after seeing their results', async () => {
    const { tool, run } = lookupTool()
    const both = fauxAssistantMessage(
      [fauxToolCall('lookup', { term: 'uno' }), fauxToolCall('submit', { answer: 'Antes.' })],
      { stopReason: 'toolUse' }
    )
    const { stream, calls } = scripted([both, calling('submit', { answer: 'Después.' })])
    const llm = createPiLlm({ stream, getModel: async () => modelOf('anthropic-messages') })

    const result = await llm.callWithTools({ ...request, tools: [tool] })

    expect(result.answer).toEqual({ answer: 'Después.' })
    expect(run).toHaveBeenCalledTimes(1)
    expect(result.toolCalls.map((call) => call.name)).toEqual(['lookup'])
    expect(calls).toHaveLength(2)
    expect(JSON.stringify(calls[1]?.context.messages)).toContain('{"found":"uno"}')
  })

  it('treats a submit from a failed or truncated response like structuredCall', async () => {
    const { tool } = lookupTool()
    const failed = fauxAssistantMessage(fauxToolCall('submit', { answer: 'No.' }), {
      stopReason: 'error',
      errorMessage: 'rate limited'
    })
    const truncated = fauxAssistantMessage(fauxToolCall('submit', { answer: 'Truncado.' }), {
      stopReason: 'length'
    })
    for (const [message, outcome] of [
      [failed, /The model request failed: rate limited/],
      [truncated, { answer: 'Truncado.' }]
    ] as const) {
      const plain = createPiLlm({
        stream: scripted([message]).stream,
        getModel: async () => modelOf('anthropic-messages')
      })
      const agent = createPiLlm({
        stream: scripted([message]).stream,
        getModel: async () => modelOf('anthropic-messages')
      })
      if (outcome instanceof RegExp) {
        await expect(plain.structuredCall(request)).rejects.toThrow(outcome)
        await expect(agent.callWithTools({ ...request, tools: [tool] })).rejects.toThrow(outcome)
      } else {
        await expect(plain.structuredCall(request)).resolves.toEqual(outcome)
        expect((await agent.callWithTools({ ...request, tools: [tool] })).answer).toEqual(outcome)
      }
    }
  })

  it('does not count a submit from a truncated response as the answer', async () => {
    const { tool } = lookupTool()
    const truncated = fauxAssistantMessage(fauxToolCall('submit', { answer: 'Truncado.' }), {
      stopReason: 'length'
    })
    const llm = createPiLlm({
      stream: scripted([truncated]).stream,
      getModel: async () => modelOf('anthropic-messages')
    })
    const seen: LlmStepProgress[] = []

    const result = await llm.callWithTools({
      ...request,
      tools: [tool],
      onStepProgress: (event) => seen.push(event)
    })

    expect(result.answer).toEqual({ answer: 'Truncado.' })
    expect(seen.filter((event) => event.type === 'round-end')).toEqual([
      { type: 'round-end', outcome: 'ok', answer: false }
    ])
  })

  it('asks for the final answer when a response is cut before it submits one', async () => {
    const { tool } = lookupTool()
    const { stream, calls } = scripted([
      fauxAssistantMessage(fauxText('Una respuesta cort'), { stopReason: 'length' }),
      calling('submit', { answer: 'Listo.' })
    ])
    const llm = createPiLlm({ stream, getModel: async () => modelOf('anthropic-messages') })

    const { answer } = await llm.callWithTools({ ...request, tools: [tool] })

    expect(answer).toEqual({ answer: 'Listo.' })
    expect(calls).toHaveLength(2)
  })

  it('asks for the final answer without tools when the model answers in prose', async () => {
    const { tool } = lookupTool()
    const { stream, calls } = scripted([
      fauxAssistantMessage(fauxText('Una respuesta en prosa.')),
      calling('submit', { answer: 'Listo.' })
    ])
    const llm = createPiLlm({ stream, getModel: async () => modelOf('anthropic-messages') })

    const result = await llm.callWithTools({ ...request, tools: [tool] })

    expect(result.answer).toEqual({ answer: 'Listo.' })
    expect(calls).toHaveLength(2)
    expect(calls[1] && getCurrentTools(calls[1].context.messages).map((declared) => declared.name)).toEqual([
      'submit'
    ])
    expect(calls[1]?.options).toMatchObject({ toolChoice: { type: 'tool', name: 'submit' } })
  })

  it('ends before calling the model when the caller signal is already aborted', async () => {
    const { tool } = lookupTool()
    const controller = new AbortController()
    controller.abort()
    const { stream, calls } = scripted([])
    const llm = createPiLlm({ stream, getModel: async () => modelOf('anthropic-messages') })

    await expect(llm.callWithTools({ ...request, tools: [tool], signal: controller.signal })).rejects.toThrow(
      /aborted/
    )
    expect(calls).toHaveLength(0)
  })

  it('with no tools sends the same request as structuredCall, returns no tool calls and only the inquiry path carries partial answer text', async () => {
    const message = calling('submit', { answer: 'Hola mundo.' })
    const partial: AssistantMessage = {
      ...message,
      content: [{ type: 'toolCall', id: 'submit-1', name: 'submit', arguments: { answer: 'Hola' } }]
    }
    const events: AssistantMessageEvent[] = [
      { type: 'toolcall_start', contentIndex: 0, partial: message },
      { type: 'toolcall_delta', contentIndex: 0, delta: '{"answer":"Hola"', partial }
    ]
    const play = () => {
      const response = createAssistantMessageEventStream()
      for (const event of events) response.push(event)
      response.push({ type: 'done', reason: 'stop', message })
      return response
    }
    const plainCalls: { context?: Context | undefined; options?: ProviderStreamOptions | undefined }[] = []
    const toolsCalls: { context?: Context | undefined; options?: ProviderStreamOptions | undefined }[] = []
    const plain = vi.fn<StreamFn>((_model, context, options) => {
      plainCalls.push({ context, options })
      return play()
    })
    const withTools = vi.fn<StreamFn>((_model, context, options) => {
      toolsCalls.push({ context, options })
      return play()
    })
    const model = modelOf('anthropic-messages')
    const plainLlm = createPiLlm({ stream: plain, getModel: async () => model })
    const toolsLlm = createPiLlm({ stream: withTools, getModel: async () => model })
    const plainProgress: LlmProgress[] = []
    const toolsProgress: LlmProgress[] = []
    const toolsSteps: LlmStepProgress[] = []

    const answer = await plainLlm.structuredCall({
      ...request,
      onProgress: (progress) => plainProgress.push(progress)
    })
    const result = await toolsLlm.callWithTools({
      ...request,
      tools: [],
      onProgress: (progress) => toolsProgress.push(progress),
      onStepProgress: (progress) => toolsSteps.push(progress)
    })

    expect(result).toEqual({ answer, toolCalls: [] })
    expect(plainProgress.some((progress) => progress.type === 'writing' && progress.text !== undefined)).toBe(
      false
    )
    expect(toolsProgress).toContainEqual({ type: 'writing', text: 'Hola' })
    expect(toolsSteps).toContainEqual({ type: 'answer-start' })
    const requestOf = (context: Context | undefined) => ({
      systemPrompt: context?.systemPrompt,
      tools: context?.tools,
      messages: context?.messages.map(({ role, content }) => ({ role, content }))
    })
    expect(requestOf(toolsCalls[0]?.context)).toEqual(requestOf(plainCalls[0]?.context))
    expect(toolsCalls[0]?.options).toMatchObject({
      temperature: 0,
      toolChoice: { type: 'tool', name: 'submit' }
    })
  })

  it('reports each model round and each tool call as progress, without duplicates', async () => {
    const { tool } = lookupTool()
    const { stream } = scripted([calling('lookup', { term: 'uno' }), calling('submit', { answer: 'Listo.' })])
    const llm = createPiLlm({ stream, getModel: async () => modelOf('anthropic-messages') })
    const seen: (LlmProgress | LlmStepProgress)[] = []

    await llm.callWithTools({
      ...request,
      tools: [tool],
      onProgress: (progress) => seen.push(progress),
      onStepProgress: (progress) => seen.push(progress)
    })

    expect(seen.filter((event) => event.type === 'round-start')).toHaveLength(2)
    expect(seen.filter((event) => event.type === 'round-end')).toEqual([
      { type: 'round-end', outcome: 'ok', answer: false },
      { type: 'round-end', outcome: 'ok', answer: true }
    ])
    expect(seen.filter((event) => event.type === 'tool-start')).toEqual([
      { type: 'tool-start', id: expect.any(String), name: 'lookup', input: { term: 'uno' } }
    ])
    expect(seen.filter((event) => event.type === 'tool-end')).toEqual([
      {
        type: 'tool-end',
        id: expect.any(String),
        name: 'lookup',
        outcome: 'ok',
        output: { found: 'uno' }
      }
    ])
    const firstRoundEnd = seen.findIndex((event) => event.type === 'round-end')
    const toolStart = seen.findIndex((event) => event.type === 'tool-start')
    const toolEnd = seen.findIndex((event) => event.type === 'tool-end')
    const secondRoundStart = seen.findIndex((event, index) => index > toolEnd && event.type === 'round-start')
    expect(firstRoundEnd).toBeLessThan(toolStart)
    expect(toolStart).toBeLessThan(toolEnd)
    expect(toolEnd).toBeLessThan(secondRoundStart)
  })

  it('reports one round for a fast-tier retry and a failed tool without its error text', async () => {
    const failure = fauxAssistantMessage([], { stopReason: 'error', errorMessage: 'secret provider error' })
    const codex = {
      ...modelOf('openai-codex-responses'),
      provider: 'openai-codex',
      id: 'gpt-6.1-sol'
    } as Model<Api>
    const answers = [failure, calling('lookup', { term: 'uno' }), calling('submit', { answer: 'Listo.' })]
    let calls = 0
    const stream = vi.fn<StreamFn>(() => playing(answers[calls++] ?? failure))
    const failing: LlmTool = {
      name: 'lookup',
      description: 'Fails.',
      input: z.object({ term: z.string() }),
      run: async () => {
        throw new Error('secret provider error')
      }
    }
    const llm = createPiLlm({
      stream,
      getModel: async () => codex,
      fastMode: () => true,
      log: () => {}
    })
    const seen: (LlmProgress | LlmStepProgress)[] = []

    const result = await llm.callWithTools({
      ...request,
      tools: [failing],
      onProgress: (progress) => seen.push(progress),
      onStepProgress: (progress) => seen.push(progress)
    })

    expect(result.toolCalls[0]).toMatchObject({ outcome: 'error', error: 'secret provider error' })
    expect(seen.filter((event) => event.type === 'round-start')).toHaveLength(3)
    expect(seen.filter((event) => event.type === 'round-end')).toEqual([
      { type: 'round-end', outcome: 'ok', answer: false },
      { type: 'round-end', outcome: 'ok', answer: true }
    ])
    const toolEnd = seen.find((event) => event.type === 'tool-end')
    expect(toolEnd).toEqual(expect.objectContaining({ type: 'tool-end', name: 'lookup', outcome: 'error' }))
    expect(JSON.stringify(seen.filter((event) => event.type === 'tool-end'))).not.toContain(
      'secret provider error'
    )
  })

  it('reports each forced final and cut-answer round without a running duplicate', async () => {
    const { tool } = lookupTool()
    const { stream } = scripted([
      fauxAssistantMessage(fauxText('Una respuesta cort'), { stopReason: 'length' }),
      calling('submit', { answer: 'Listo.' })
    ])
    const llm = createPiLlm({ stream, getModel: async () => modelOf('anthropic-messages') })
    const seen: (LlmProgress | LlmStepProgress)[] = []

    const { answer } = await llm.callWithTools({
      ...request,
      tools: [tool],
      onProgress: (progress) => seen.push(progress),
      onStepProgress: (progress) => seen.push(progress)
    })

    expect(answer).toEqual({ answer: 'Listo.' })
    expect(seen.filter((event) => event.type === 'round-start')).toHaveLength(2)
    expect(seen.filter((event) => event.type === 'round-end')).toHaveLength(2)
  })

  it('reports answer-start only when the provider reports the submit tool call, not caller tools', async () => {
    const { tool } = lookupTool()
    const answers = [calling('lookup', { term: 'uno' }), calling('submit', { answer: 'Listo.' })]
    let index = 0
    const stream = vi.fn<StreamFn>(() => {
      const message = answers[index++] as AssistantMessage
      const response = createAssistantMessageEventStream()
      response.push({ type: 'toolcall_start', contentIndex: 0, partial: message })
      if (index === 1) {
        const partial: AssistantMessage = {
          ...message,
          content: [
            { type: 'toolCall', id: 'lookup-1', name: 'lookup', arguments: { term: 'uno', answer: 'NO' } }
          ]
        }
        response.push({ type: 'toolcall_delta', contentIndex: 0, delta: '{"term":"uno"', partial })
      }
      if (index === 2) {
        const partial: AssistantMessage = {
          ...message,
          content: [{ type: 'toolCall', id: 'submit-1', name: 'submit', arguments: { answer: 'Listo' } }]
        }
        response.push({ type: 'toolcall_delta', contentIndex: 0, delta: '{"answer":"Listo"', partial })
      }
      response.push({ type: 'done', reason: 'stop', message })
      return response
    })
    const llm = createPiLlm({ stream, getModel: async () => modelOf('anthropic-messages') })
    const seen: LlmStepProgress[] = []
    const progressSeen: LlmProgress[] = []

    await llm.callWithTools({
      ...request,
      tools: [tool],
      onProgress: (event) => progressSeen.push(event),
      onStepProgress: (event) => seen.push(event)
    })

    expect(progressSeen).toContainEqual({ type: 'writing', text: 'Listo' })
    expect(progressSeen).not.toContainEqual({ type: 'writing', text: 'NO' })
    expect(seen.filter((event) => event.type === 'answer-start')).toHaveLength(1)
    const secondRound = seen.findIndex((event, position) => position > 0 && event.type === 'round-start')
    const answerStart = seen.findIndex((event) => event.type === 'answer-start')
    const lastRoundEnd = seen.findLastIndex((event) => event.type === 'round-end')
    expect(answerStart).toBeGreaterThan(secondRound)
    expect(answerStart).toBeLessThan(lastRoundEnd)
  })

  it('lets the last round close as the answer when the provider sends no early writing event', async () => {
    const { tool } = lookupTool()
    const { stream } = scripted([calling('submit', { answer: 'Listo.' })])
    const llm = createPiLlm({ stream, getModel: async () => modelOf('anthropic-messages') })
    const seen: LlmStepProgress[] = []

    await llm.callWithTools({ ...request, tools: [tool], onStepProgress: (event) => seen.push(event) })

    expect(seen.filter((event) => event.type === 'answer-start')).toEqual([])
    expect(seen.filter((event) => event.type === 'round-end')).toEqual([
      { type: 'round-end', outcome: 'ok', answer: true }
    ])
  })
})
