import { describe, expect, it } from 'vitest'
import { updateDocumentStyleProfileResultSchema } from '../../analysis/schemas'
import { processFeedbackResultSchema } from '../../feedback/schemas'
import type { LlmPort, StructuredCallInput } from '../../ports/llm'
import type { RecordedSpan } from '../../ports/observability-reader'
import type { Span } from '../../ports/recorder'
import { createReplay } from './replay'

/** The system text of a recorded step, as the record keeps it: what the adapter sent, submit instruction included. */
const SYSTEM = 'Eres el agente de perfiles.\n\nAnswer only by calling the submit tool.'

/** The prompt of a recorded step. */
const PROMPT = '<perfil>Perfil actual</perfil>'

/** One model request of a catalogued step as the record answers it. */
function recordedSpan(overrides: Partial<RecordedSpan> = {}): RecordedSpan {
  return {
    id: 'm-profile',
    analysisId: 'a1',
    chunkId: null,
    part: null,
    documentKey: 'doc-1',
    step: 'profile-update',
    kind: 'model',
    startedAt: '2026-12-10T10:00:00.000Z',
    endedAt: '2026-12-10T10:00:04.000Z',
    firstTokenAt: null,
    provider: 'anthropic',
    model: 'claude-x',
    fastTier: false,
    promptVersion: 'v1',
    responseId: 'r1',
    stopReason: 'toolUse',
    error: null,
    inputTokens: 100,
    outputTokens: 20,
    cacheReadTokens: 0,
    cacheWriteTokens: 0,
    reasoningTokens: null,
    cost: 0.5,
    inputCost: 0.2,
    outputCost: 0.3,
    cacheReadCost: 0,
    cacheWriteCost: 0,
    system: SYSTEM,
    input: PROMPT,
    output: '{"profileMarkdown":"# Nuevo","changeSummary":"Añadido."}',
    images: false,
    ...overrides
  }
}

/** A replay over one recorded step, with a model that keeps its calls and a record of its own. */
function arranging(span: RecordedSpan | undefined) {
  const calls: StructuredCallInput<unknown>[] = []
  const kept: Span[] = []
  const llm = {
    structuredCall: async (input: StructuredCallInput<unknown>) => {
      calls.push(input)
      kept.push({
        id: `replay-${calls.length}`,
        analysisId: input.trace?.analysisId ?? null,
        documentKey: input.trace?.documentKey ?? null,
        step: input.step ?? null,
        kind: 'model',
        startedAt: 's',
        endedAt: 'e',
        system: input.system,
        input: input.prompt
      })
      return input.schema.parse(
        input.schema === processFeedbackResultSchema
          ? { status: 'ignored', decisionSummary: 'Nada que cambiar.' }
          : { profileMarkdown: '# Otro', changeSummary: 'Cambiado.' }
      )
    }
  } as LlmPort
  const replay = createReplay({
    reader: {
      analysis: async () => undefined,
      span: async (id) => (span && id === span.id ? span : undefined)
    },
    llm,
    recorder: {
      recordSpan: async (keptSpan: Span) => void kept.push(keptSpan),
      recordSuggestions: async () => {},
      recordDecision: async () => {}
    },
    current: { genre: () => undefined, instructions: async () => undefined }
  })
  return { replay, calls, kept }
}

describe('replay of one recorded model step', () => {
  it('sends a recorded profile-update step again with its own system text and prompt, and answers before and after', async () => {
    const { replay, calls, kept } = arranging(recordedSpan())

    const result = await replay.span({ testId: 't1', spanId: 'm-profile' })

    expect(calls).toHaveLength(1)
    const call = calls[0] as StructuredCallInput<unknown>
    expect(call.step).toBe('profile-update')
    expect(call.system).toBe(SYSTEM)
    expect(call.prompt).toBe(PROMPT)
    expect(call.schema).toBe(updateDocumentStyleProfileResultSchema)
    expect(call.trace).toEqual({ analysisId: 't1', documentKey: 'doc-1' })
    expect(call.temperature).toBeUndefined()
    expect(result).toEqual({
      before: { profileMarkdown: '# Nuevo', changeSummary: 'Añadido.' },
      after: { profileMarkdown: '# Otro', changeSummary: 'Cambiado.' },
      step: 'profile-update',
      recorded: { provider: 'anthropic', model: 'claude-x', fastTier: false, promptVersion: 'v1' }
    })
    // What the replay sent goes to the tests' record, under the test's id, and nowhere else.
    expect(kept.map((span) => [span.analysisId, span.step])).toEqual([['t1', 'profile-update']])
  })

  it('asks a recorded feedback step for the feedback answer, even when it belongs to no analysis', async () => {
    const { replay, calls } = arranging(
      recordedSpan({
        id: 'm-feedback',
        analysisId: null,
        documentKey: null,
        step: 'feedback',
        output: '{"status":"updated","decisionSummary":"Voseo.","profileMarkdown":"# Perfil"}'
      })
    )

    const result = await replay.span({ testId: 't1', spanId: 'm-feedback' })

    expect(calls[0]?.schema).toBe(processFeedbackResultSchema)
    expect(calls[0]?.step).toBe('feedback')
    expect(calls[0]?.trace).toEqual({ analysisId: 't1', documentKey: '' })
    expect(result.before).toEqual({
      status: 'updated',
      decisionSummary: 'Voseo.',
      profileMarkdown: '# Perfil'
    })
    expect(result.after).toEqual({ status: 'ignored', decisionSummary: 'Nada que cambiar.' })
  })

  it('sends a profile-chat step recorded as text only with temperature 0', async () => {
    const { replay, calls } = arranging(
      recordedSpan({
        id: 'm-chat',
        analysisId: null,
        documentKey: null,
        step: 'profile-chat',
        images: false
      })
    )

    await replay.span({ testId: 't1', spanId: 'm-chat' })

    expect(calls[0]?.step).toBe('profile-chat')
    expect(calls[0]?.temperature).toBe(0)
    expect(calls[0]?.schema).toBe(updateDocumentStyleProfileResultSchema)
  })

  it('sends a historical profile-update step again although the record kept no picture flag', async () => {
    const { replay, calls } = arranging(recordedSpan({ images: null }))

    await replay.span({ testId: 't1', spanId: 'm-profile' })

    expect(calls).toHaveLength(1)
  })

  it('applies each edit to the system text and prompt, taking its new text literally', async () => {
    const { replay, calls } = arranging(recordedSpan())

    await replay.span({
      testId: 't1',
      spanId: 'm-profile',
      edits: [
        { old: 'Perfil actual', new: 'Cuesta $& y $1.' },
        { old: 'Eres el agente', new: 'Sos el agente' }
      ]
    })

    const call = calls[0] as StructuredCallInput<unknown>
    expect(call.prompt).toBe('<perfil>Cuesta $& y $1.</perfil>')
    expect(call.system).toBe(`Sos el agente de perfiles.\n\nAnswer only by calling the submit tool.`)
  })

  it('refuses an edit that matches neither text, before any model call', async () => {
    const { replay, calls } = arranging(recordedSpan())

    await expect(
      replay.span({ testId: 't1', spanId: 'm-profile', edits: [{ old: 'no está', new: 'x' }] })
    ).rejects.toThrow('The edit matches nothing in step m-profile: "no está"')
    expect(calls).toEqual([])
  })

  it.each([
    ['unknown', undefined, 'The record has no step m-profile.'],
    [
      'a local step',
      recordedSpan({ kind: 'local' }),
      'Step m-profile calls no model, so it cannot be sent again.'
    ],
    [
      'a correction pass',
      recordedSpan({ step: 'correction' }),
      'Step m-profile is the correction pass of a part: test it through its part, not by its step.'
    ],
    [
      'the instructions pass',
      recordedSpan({ step: 'instructions' }),
      'Step m-profile is the instructions pass of a part: test it through its part, not by its step.'
    ],
    [
      'a step that is no catalogue entry',
      recordedSpan({ step: 'manuscript' }),
      'Step m-profile is the manuscript step, which a test cannot send again.'
    ],
    [
      'a step that names no step',
      recordedSpan({ step: null }),
      'Step m-profile is no catalogued step, which a test cannot send again.'
    ],
    [
      'a failed request',
      recordedSpan({ error: '429 overloaded' }),
      'The recorded request m-profile failed, so it has no answer to compare.'
    ],
    [
      'a request the record kept no system text for',
      recordedSpan({ system: null }),
      'The record kept no system text or input for step m-profile, so it cannot be sent again.'
    ],
    [
      'a request the record kept no prompt for',
      recordedSpan({ input: null }),
      'The record kept no system text or input for step m-profile, so it cannot be sent again.'
    ],
    [
      'a request the record kept no answer for',
      recordedSpan({ output: null }),
      'The record kept no answer for step m-profile, so there is nothing to compare.'
    ],
    [
      'a request that carried pictures',
      recordedSpan({ images: true }),
      'Step m-profile carried pictures with its prompt, which the record does not keep, so it cannot be sent again.'
    ],
    [
      'a profile-chat step recorded without knowing whether it carried pictures',
      recordedSpan({ step: 'profile-chat', images: null }),
      'The record did not keep whether step m-profile carried pictures, so it cannot be sent again as text.'
    ]
  ])('refuses %s, before any model call', async (_case, span, message) => {
    const { replay, calls } = arranging(span)

    await expect(replay.span({ testId: 't1', spanId: 'm-profile' })).rejects.toThrow(message)
    expect(calls).toEqual([])
  })
})
