import { describe, expect, it } from 'vitest'
import type { LlmProgress, LlmStepProgress, ToolCallInput, ToolLlmPort } from '../../ports/llm'
import type { InquiryThread } from '../conversation/conversation.types'

/** A consultation about a pending track change. */
const THREAD: InquiryThread = {
  id: 'thread-1',
  context: {
    card: {
      id: 'card-1',
      type: 'track-change',
      category: 'lexico',
      severity: 'low',
      context: 'Subió para arriba sin mirar.',
      anchor: 'Subió para arriba',
      original: 'Subió para arriba',
      suggestedText: 'Subió',
      justification: 'Pleonasmo.'
    },
    surrounding: { before: 'La puerta se cerró.', after: 'Nadie lo siguió.' }
  },
  turns: []
}

/** A cited source used by the steps tests. */
const SOURCE = {
  number: 1,
  title: 'tilde',
  url: 'https://www.rae.es/dpd/tilde',
  kind: 'specialist' as const
}

/** A model that reports the given progress while it answers, recording the call. */
function modelWithProgress(events: (LlmProgress | LlmStepProgress)[], answer = 'Respuesta.') {
  const calls: ToolCallInput<unknown>[] = []
  const llm: ToolLlmPort = {
    structuredCall: async () => {
      throw new Error('structuredCall is not used')
    },
    imageSupport: async () => ({ supported: false, model: undefined }),
    callWithTools: async (input) => {
      calls.push(input as ToolCallInput<unknown>)
      for (const event of events) {
        if (['round-start', 'round-end', 'answer-start', 'tool-start', 'tool-end'].includes(event.type)) {
          input.onStepProgress?.(event as LlmStepProgress)
        } else {
          input.onProgress?.(event as LlmProgress)
        }
      }
      return { answer: input.schema.parse({ answer }), toolCalls: [] }
    }
  }
  return { llm, calls }
}

describe('askInvestigator, steps and per-question model', () => {
  it('passes the per-question model through the port and returns the collected steps', async () => {
    const recorded: unknown[] = []
    let reportCount = 0
    const { llm, calls } = modelWithProgress([
      { type: 'round-start' },
      { type: 'answer-start' },
      { type: 'writing' },
      { type: 'checking' },
      { type: 'round-end', outcome: 'ok', answer: true }
    ])
    const { askInvestigator } = await import('./index')

    const answer = await askInvestigator(llm, THREAD, '¿Por qué?', undefined, [], false, {
      model: 'provider/model-a',
      onProgress: (state) => {
        reportCount += 1
        recorded.push(state)
      }
    })

    expect(calls[0]?.model).toBe('provider/model-a')
    expect(answer.steps?.map((step) => [step.kind, step.state])).toEqual([
      ['read_card', 'ok'],
      ['write_answer', 'ok']
    ])
    expect(reportCount).toBeGreaterThan(0)
    expect(recorded.length).toBe(reportCount)
  })

  it('turns tool events into steps with results and leaves failed tools without error text', async () => {
    const sourceText = 'x'.repeat(300)
    const { llm } = modelWithProgress([
      { type: 'round-start' },
      { type: 'round-end', outcome: 'ok', answer: false },
      { type: 'tool-start', id: 'a', name: 'read_rae_entry', input: { query: 'tilde' } },
      {
        type: 'tool-end',
        id: 'a',
        name: 'read_rae_entry',
        outcome: 'ok',
        output: { outcome: 'found', entries: [{ title: 'tilde', text: sourceText }] }
      },
      { type: 'tool-start', id: 'b', name: 'search_web', input: { query: 'coma' } },
      { type: 'tool-end', id: 'b', name: 'search_web', outcome: 'error' },
      { type: 'round-start' },
      { type: 'round-end', outcome: 'ok', answer: true }
    ])
    const { askInvestigator } = await import('./index')

    const answer = await askInvestigator(llm, THREAD, '¿Por qué?', undefined, [], true, {
      onProgress: () => {}
    })

    expect(answer.steps).toEqual([
      { kind: 'read_card', state: 'ok', durationMs: expect.any(Number) },
      {
        kind: 'read_rae_entry',
        state: 'ok',
        durationMs: expect.any(Number),
        query: 'tilde',
        result: 'tilde'
      },
      { kind: 'search_web', state: 'error', durationMs: expect.any(Number), query: 'coma' },
      { kind: 'write_answer', state: 'ok', durationMs: expect.any(Number) }
    ])
    expect(JSON.stringify(answer)).not.toContain('Se alcanzó')
    expect(SOURCE.url).toContain('https')
  })

  it('does not collect steps or pass progress without the option, as before', async () => {
    const { llm, calls } = modelWithProgress([])
    const { askInvestigator } = await import('./index')

    expect(await askInvestigator(llm, THREAD, '¿Por qué?')).toEqual({ answer: 'Respuesta.' })
    expect(calls[0]?.onProgress).toBeUndefined()
    expect(calls[0]?.onStepProgress).toBeUndefined()
    expect(calls[0]).not.toHaveProperty('model')
  })

  it('closes whatever is still open when the question ends, never returning a running step', async () => {
    const { llm } = modelWithProgress([
      { type: 'round-start' },
      { type: 'tool-start', id: 'open', name: 'search_rae', input: { query: 'q' } }
    ])
    const { askInvestigator } = await import('./index')

    const answer = await askInvestigator(llm, THREAD, '¿Por qué?', undefined, [], false, {
      onProgress: () => {}
    })

    expect(answer.steps?.some((step) => step.state === 'running')).toBe(false)
    expect(answer.steps?.map((step) => step.kind)).toEqual(['read_card', 'search_rae'])
  })
})
