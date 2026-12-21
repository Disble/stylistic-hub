import { describe, expect, it } from 'vitest'
import { updateDocumentStyleProfileResultSchema } from '../../analysis/schemas'
import { processFeedbackResultSchema } from '../../feedback/schemas'
import type { LlmPort, StructuredCallInput } from '../../ports/llm'
import type { RecordedSpan } from '../../ports/observability-reader'
import type { Span } from '../../ports/recorder'
import { prompt, recordedSpan, system } from '../experiments-service/experiments-service.test.helpers'
import { createReplay } from './replay'

/** The recorded request this suite replays, under its id, as `overrides` changes it. */
const recorded = (overrides: Partial<RecordedSpan> = {}) => recordedSpan('m-profile', overrides)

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
    const { replay, calls, kept } = arranging(recorded())

    const result = await replay.span({ testId: 't1', spanId: 'm-profile' })

    expect(calls).toHaveLength(1)
    const call = calls[0] as StructuredCallInput<unknown>
    expect(call.step).toBe('profile-update')
    expect(call.system).toBe(system())
    expect(call.prompt).toBe(prompt())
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
      recorded({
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
      recorded({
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
    const { replay, calls } = arranging(recorded({ images: null }))

    await replay.span({ testId: 't1', spanId: 'm-profile' })

    expect(calls).toHaveLength(1)
  })

  it('applies each edit to the system text and prompt, taking its new text literally', async () => {
    const { replay, calls } = arranging(recorded())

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
    const { replay, calls } = arranging(recorded())

    await expect(
      replay.span({ testId: 't1', spanId: 'm-profile', edits: [{ old: 'no está', new: 'x' }] })
    ).rejects.toThrow('The edit matches nothing in step m-profile: "no está"')
    expect(calls).toEqual([])
  })

  it.each([
    ['unknown', undefined, 'The record has no step m-profile.'],
    [
      'a local step',
      recorded({ kind: 'local' }),
      'Step m-profile calls no model, so it cannot be sent again.'
    ],
    [
      'a correction pass',
      recorded({ step: 'correction' }),
      'Step m-profile is the correction pass of a part: test it through its part, not by its step.'
    ],
    [
      'the instructions pass',
      recorded({ step: 'instructions' }),
      'Step m-profile is the instructions pass of a part: test it through its part, not by its step.'
    ],
    [
      'a step that is no catalogue entry',
      recorded({ step: 'manuscript' }),
      'Step m-profile is the manuscript step, which a test cannot send again.'
    ],
    [
      'a step that names no step',
      recorded({ step: null }),
      'Step m-profile is no catalogued step, which a test cannot send again.'
    ],
    [
      'a failed request',
      recorded({ error: '429 overloaded' }),
      'The recorded request m-profile failed, so it has no answer to compare.'
    ],
    [
      'a request the record kept no system text for',
      recorded({ system: null }),
      'The record kept no system text or input for step m-profile, so it cannot be sent again.'
    ],
    [
      'a request the record kept no prompt for',
      recorded({ input: null }),
      'The record kept no system text or input for step m-profile, so it cannot be sent again.'
    ],
    [
      'a request the record kept no answer for',
      recorded({ output: null }),
      'The record kept no answer for step m-profile, so there is nothing to compare.'
    ],
    [
      'a request that carried pictures',
      recorded({ images: true }),
      'Step m-profile carried pictures with its prompt, which the record does not keep, so it cannot be sent again.'
    ],
    [
      'a profile-chat step recorded without knowing whether it carried pictures',
      recorded({ step: 'profile-chat', images: null }),
      'The record did not keep whether step m-profile carried pictures, so it cannot be sent again as text.'
    ]
  ])('refuses %s, before any model call', async (_case, span, message) => {
    const { replay, calls } = arranging(span)

    await expect(replay.span({ testId: 't1', spanId: 'm-profile' })).rejects.toThrow(message)
    expect(calls).toEqual([])
  })
})
