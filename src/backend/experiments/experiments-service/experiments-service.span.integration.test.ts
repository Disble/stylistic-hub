import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { DatabaseSync } from 'node:sqlite'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { processFeedbackResultSchema } from '../../feedback/schemas'
import { openDatabase } from '../../adapters/sqlite/database'
import { SqliteExperimentRepository } from '../../adapters/sqlite/experiment-repository'
import type { LlmPort, StructuredCallInput } from '../../ports/llm'
import type { RecordedSpan } from '../../ports/observability-reader'
import type { Span } from '../../ports/recorder'
import { createReplay } from '../replay'
import { createExperimentsService } from './experiments-service'

/** The system text of a recorded step, as the record keeps it, submit instruction included. */
const SYSTEM = 'Eres el agente de perfiles.\n\nAnswer only by calling the submit tool.'

/** The prompt of a recorded step. */
const PROMPT = '<perfil>Perfil actual</perfil>'

/** One recorded model request of a catalogued step. */
function recordedSpan(id: string, overrides: Partial<RecordedSpan> = {}): RecordedSpan {
  return {
    id,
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

describe('experiments service, a test of one recorded model step', () => {
  /** Fresh folder for each test's database. */
  let dir: string
  /** This test's hub database. */
  let db: DatabaseSync

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'hub-experiments-span-'))
    db = openDatabase(join(dir, 'stylistic.db'))
  })

  afterEach(() => {
    db.close()
    rmSync(dir, { recursive: true, force: true })
  })

  /** The service over the real repository, a record the test fills with spans and a model that keeps its calls. */
  function arranging(spans: RecordedSpan[]) {
    const record = new Map(spans.map((span) => [span.id, span]))
    const kept: Span[] = []
    const calls: StructuredCallInput<unknown>[] = []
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
          provider: 'replay-provider',
          model: 'replay-model',
          fastTier: true,
          promptVersion: 'p-replay',
          cost: 0.01,
          inputTokens: 30,
          outputTokens: 4,
          cacheReadTokens: 1,
          cacheWriteTokens: 0,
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
    const recorder = {
      recordSpan: async (span: Span) => void kept.push(span),
      recordSuggestions: async () => {},
      recordDecision: async () => {}
    }
    const reader = {
      analysis: async () => undefined,
      span: async (id: string) => record.get(id)
    }
    const repository = new SqliteExperimentRepository(db)
    const service = createExperimentsService({
      repository,
      analyses: { suggestion: () => undefined },
      reader,
      testsReader: {
        analysis: async (id) => {
          const own = kept.filter((span) => span.analysisId === id) as unknown as RecordedSpan[]
          return own.length ? { analysisId: id, documentKey: null, spans: own, suggestions: [] } : undefined
        }
      },
      replay: createReplay({
        reader,
        llm,
        recorder,
        current: { genre: () => undefined, instructions: async () => undefined }
      })
    })
    return { service, repository, calls, kept, record }
  }

  /** Waits until the test is no longer running, and returns it as the service reads it. */
  async function finished(
    service: Awaited<ReturnType<typeof arranging>>['service'],
    experimentId: string,
    id: string
  ) {
    await vi.waitFor(async () => {
      const found = (await service.get(experimentId)).tests.find((test) => test.id === id)
      expect(found?.state).not.toBe('running')
    })
    return (await service.get(experimentId)).tests.find((test) => test.id === id)
  }

  describe('plan', () => {
    it('stores a planned test of the recorded step with the estimate the record holds, and launches nothing', async () => {
      const { service, calls, kept } = arranging([recordedSpan('m-profile')])
      const { id: experimentId } = await service.open({ name: 'Perfil' })

      const planned = await service.plan({
        experimentId,
        spanId: 'm-profile',
        edits: [{ old: 'Perfil actual', new: 'Perfil de hoy' }],
        expects: 'The profile keeps the voseo.'
      })

      expect(planned).toMatchObject({
        experimentId,
        analysisId: 'a1',
        parts: [],
        spanId: 'm-profile',
        edits: [{ pass: 'profile-update', old: 'Perfil actual', new: 'Perfil de hoy' }],
        watchedSuggestionId: null,
        expects: 'The profile keeps the voseo.',
        state: 'planned',
        result: null,
        error: null,
        finishedAt: null,
        // What the recorded request cost: 0.5, and (100 + 20) tokens, one request.
        estimate: { cost: 0.5, tokens: 120, requests: 1 }
      })
      expect((await service.get(experimentId)).tests).toEqual([planned])
      expect(calls).toEqual([])
      expect(kept).toEqual([])
    })

    it('plans a recorded step that belongs to no analysis, storing no analysis id for it', async () => {
      const { service } = arranging([
        recordedSpan('m-feedback', { analysisId: null, documentKey: null, step: 'feedback' })
      ])
      const { id: experimentId } = await service.open({ name: 'Comentario' })

      const planned = await service.plan({ experimentId, spanId: 'm-feedback' })

      expect(planned).toMatchObject({
        spanId: 'm-feedback',
        analysisId: '',
        parts: [],
        estimate: { requests: 1 }
      })
    })

    it('refuses an unknown, local, correction, failed or pictured step, storing nothing and spending nothing', async () => {
      const { service, calls, kept } = arranging([
        recordedSpan('m-local', { kind: 'local' }),
        recordedSpan('m-pass', { step: 'correction' }),
        recordedSpan('m-failed', { error: '429 overloaded' }),
        recordedSpan('m-pictures', { step: 'profile-chat', images: true }),
        recordedSpan('m-chat-unknown', { step: 'profile-chat', images: null })
      ])
      const { id: experimentId } = await service.open({ name: 'Perfil' })
      const refuse = (spanId: string, message: string) =>
        expect(service.plan({ experimentId, spanId })).rejects.toThrow(message)

      await refuse('nope', 'The record has no step nope.')
      await refuse('m-local', 'Step m-local calls no model, so it cannot be sent again.')
      await refuse(
        'm-pass',
        'Step m-pass is the correction pass of a part: test it through its part, not by its step.'
      )
      await refuse('m-failed', 'The recorded request m-failed failed, so it has no answer to compare.')
      await refuse(
        'm-pictures',
        'Step m-pictures carried pictures with its prompt, which the record does not keep, so it cannot be sent again.'
      )
      await refuse(
        'm-chat-unknown',
        'The record did not keep whether step m-chat-unknown carried pictures, so it cannot be sent again as text.'
      )
      expect((await service.get(experimentId)).tests).toEqual([])
      expect(calls).toEqual([])
      expect(kept).toEqual([])
    })

    it('refuses an edit that matches nothing and stores nothing', async () => {
      const { service, calls } = arranging([recordedSpan('m-profile')])
      const { id: experimentId } = await service.open({ name: 'Perfil' })

      await expect(
        service.plan({ experimentId, spanId: 'm-profile', edits: [{ old: 'no está', new: 'x' }] })
      ).rejects.toThrow('The edit matches nothing in step m-profile: "no está"')
      expect((await service.get(experimentId)).tests).toEqual([])
      expect(calls).toEqual([])
    })

    it('rejects an experiment that does not exist', async () => {
      const { service } = arranging([recordedSpan('m-profile')])

      await expect(service.plan({ experimentId: 'nope', spanId: 'm-profile' })).rejects.toThrow(
        'No experiment nope.'
      )
    })
  })

  describe('run', () => {
    /** An experiment with one planned test of `spanId`. */
    async function planned(
      context: ReturnType<typeof arranging>,
      spanId: string,
      edits?: { old: string; new: string }[]
    ) {
      const { id: experimentId } = await context.service.open({ name: 'e' })
      const test = await context.service.plan({
        experimentId,
        spanId,
        ...(edits && { edits }),
        expects: 'The profile keeps the voseo.'
      })
      return { experimentId, test }
    }

    it('sends the recorded step again and stores before, after and both provenances, with no verdict', async () => {
      const context = arranging([recordedSpan('m-profile')])
      const { experimentId, test } = await planned(context, 'm-profile', [
        { old: 'Perfil actual', new: 'Perfil de hoy' }
      ])

      await context.service.run(test.id)
      const done = await finished(context.service, experimentId, test.id)

      expect(done).toMatchObject({ state: 'done', error: null, expects: 'The profile keeps the voseo.' })
      expect(done?.result?.parts).toEqual([])
      // What the replay spent, from the tests' record: 0.01 and 30 + 4 + 1 tokens, one request.
      expect(done?.result).toMatchObject({ cost: 0.01, tokens: 35, requests: 1 })
      expect(done?.result?.span).toEqual({
        spanId: 'm-profile',
        step: 'profile-update',
        before: { profileMarkdown: '# Nuevo', changeSummary: 'Añadido.' },
        after: { profileMarkdown: '# Otro', changeSummary: 'Cambiado.' },
        provenance: {
          recorded: { provider: 'anthropic', model: 'claude-x', fastTier: false, promptVersion: 'v1' },
          replay: {
            provider: 'replay-provider',
            model: 'replay-model',
            fastTier: true,
            promptVersion: 'p-replay'
          }
        }
      })
      // No verdict: the result keeps the two answers and nothing that grades them.
      expect(Object.keys(done?.result?.span ?? {})).toEqual([
        'spanId',
        'step',
        'before',
        'after',
        'provenance'
      ])
      expect(context.calls).toHaveLength(1)
      const call = context.calls[0] as StructuredCallInput<unknown>
      expect(call.prompt).toBe('<perfil>Perfil de hoy</perfil>')
      expect(call.system).toBe(SYSTEM)
      expect(call.trace?.analysisId).toBe(test.id)
      expect(context.kept.every((span) => span.analysisId === test.id)).toBe(true)
    })

    it('asks the feedback answer for a feedback step and the profile answer at temperature 0 for a text-only profile-chat step', async () => {
      const context = arranging([
        recordedSpan('m-feedback', { analysisId: null, documentKey: null, step: 'feedback' }),
        recordedSpan('m-chat', { analysisId: null, documentKey: null, step: 'profile-chat', images: false })
      ])
      const feedback = await planned(context, 'm-feedback')
      const chat = await planned(context, 'm-chat')

      await context.service.run(feedback.test.id)
      await context.service.run(chat.test.id)
      const doneFeedback = await finished(context.service, feedback.experimentId, feedback.test.id)
      const doneChat = await finished(context.service, chat.experimentId, chat.test.id)

      expect(
        context.calls.map((call) => [
          call.step,
          call.schema === processFeedbackResultSchema,
          call.temperature
        ])
      ).toEqual([
        ['feedback', true, undefined],
        ['profile-chat', false, 0]
      ])
      expect(doneFeedback?.result?.span?.step).toBe('feedback')
      expect(doneChat?.result?.span?.step).toBe('profile-chat')
      expect(doneChat?.result?.span?.after).toEqual({ profileMarkdown: '# Otro', changeSummary: 'Cambiado.' })
    })

    it('fails the test with the error, once, when the record no longer holds the step, and spends nothing', async () => {
      const context = arranging([recordedSpan('m-profile')])
      const { experimentId, test } = await planned(context, 'm-profile')
      context.record.delete('m-profile')

      await context.service.run(test.id)
      const failed = await finished(context.service, experimentId, test.id)

      expect(failed).toMatchObject({
        state: 'failed',
        result: null,
        error: 'The record has no step m-profile.'
      })
      expect(context.calls).toEqual([])
    })
  })

  describe('repeat', () => {
    it('plans the same recorded step again with a fresh estimate and the same edits and expectation', async () => {
      const context = arranging([recordedSpan('m-profile')])
      const { id: experimentId } = await context.service.open({ name: 'e' })
      const first = await context.service.plan({
        experimentId,
        spanId: 'm-profile',
        edits: [{ old: 'Perfil actual', new: 'Perfil de hoy' }],
        expects: 'Fewer rules.'
      })
      await context.service.run(first.id)
      const done = await finished(context.service, experimentId, first.id)
      const span = context.record.get('m-profile')
      if (span) span.cost = 0.75

      const again = await context.service.repeat(first.id)

      expect(again.id).not.toBe(first.id)
      expect(again).toMatchObject({
        experimentId,
        analysisId: 'a1',
        parts: [],
        spanId: 'm-profile',
        edits: [{ pass: 'profile-update', old: 'Perfil actual', new: 'Perfil de hoy' }],
        expects: 'Fewer rules.',
        state: 'planned',
        result: null,
        estimate: { cost: 0.75, tokens: 120, requests: 1 }
      })
      expect((await context.service.get(experimentId)).tests).toEqual([done, again])
      expect(context.calls).toHaveLength(1)
    })

    it('rejects a test that does not exist', async () => {
      const { service } = arranging([])

      await expect(service.repeat('nope')).rejects.toThrow('No test nope.')
    })
  })

  describe('recordedStepText', () => {
    it('answers the recorded text of a model step that belongs to no analysis, by its id alone, spending nothing', async () => {
      const { service, calls, kept } = arranging([
        recordedSpan('m-feedback', {
          analysisId: null,
          documentKey: null,
          step: 'feedback',
          system: 'Eres el agente de comentarios.',
          input: '<comentario>Voseo</comentario>',
          output: '{"status":"ignored","decisionSummary":"Nada."}'
        })
      ])

      expect(await service.recordedStepText('m-feedback', 'system')).toBe('Eres el agente de comentarios.')
      expect(await service.recordedStepText('m-feedback', 'input')).toBe('<comentario>Voseo</comentario>')
      expect(await service.recordedStepText('m-feedback', 'output')).toBe(
        '{"status":"ignored","decisionSummary":"Nada."}'
      )
      expect(calls).toEqual([])
      expect(kept).toEqual([])
    })

    it('answers the recorded text of a text-only profile-chat step', async () => {
      const { service } = arranging([
        recordedSpan('m-chat', { analysisId: null, documentKey: null, step: 'profile-chat', images: false })
      ])

      expect(await service.recordedStepText('m-chat', 'input')).toBe(PROMPT)
    })

    it('refuses a step of an analysis, pointing at its analysis and step ids, and spends nothing', async () => {
      const { service, calls, kept } = arranging([recordedSpan('m-profile')])

      await expect(service.recordedStepText('m-profile', 'input')).rejects.toThrow(
        'Step m-profile belongs to analysis a1: read it with analysisId, this spanId and the text.'
      )
      expect(calls).toEqual([])
      expect(kept).toEqual([])
    })

    it.each([
      ['an unknown step', [], 'The record has no step m-step.'],
      [
        'a local step',
        [recordedSpan('m-step', { kind: 'local' })],
        'Step m-step calls no model, so it cannot be sent again.'
      ],
      [
        'a correction pass',
        [recordedSpan('m-step', { step: 'correction' })],
        'Step m-step is the correction pass of a part: test it through its part, not by its step.'
      ],
      [
        'the instructions pass',
        [recordedSpan('m-step', { step: 'instructions' })],
        'Step m-step is the instructions pass of a part: test it through its part, not by its step.'
      ],
      [
        'a step that is no catalogue entry',
        [recordedSpan('m-step', { step: 'manuscript' })],
        'Step m-step is the manuscript step, which a test cannot send again.'
      ],
      [
        'a failed request',
        [recordedSpan('m-step', { analysisId: null, error: '429 overloaded' })],
        'The recorded request m-step failed, so it has no answer to compare.'
      ],
      [
        'a request the record kept no system text for',
        [recordedSpan('m-step', { analysisId: null, system: null })],
        'The record kept no system text or input for step m-step, so it cannot be sent again.'
      ],
      [
        'a request the record kept no prompt for',
        [recordedSpan('m-step', { analysisId: null, input: null })],
        'The record kept no system text or input for step m-step, so it cannot be sent again.'
      ],
      [
        'a request the record kept no answer for',
        [recordedSpan('m-step', { analysisId: null, output: null })],
        'The record kept no answer for step m-step, so there is nothing to compare.'
      ],
      [
        'a request that carried pictures',
        [recordedSpan('m-step', { analysisId: null, step: 'profile-chat', images: true })],
        'Step m-step carried pictures with its prompt, which the record does not keep, so it cannot be sent again.'
      ],
      [
        'a profile-chat step recorded before the record kept whether it carried pictures',
        [recordedSpan('m-step', { analysisId: null, step: 'profile-chat', images: null })],
        'The record did not keep whether step m-step carried pictures, so it cannot be sent again as text.'
      ]
    ])('refuses %s, spending nothing', async (_case, spans, message) => {
      const { service, calls, kept } = arranging(spans)

      await expect(service.recordedStepText('m-step', 'input')).rejects.toThrow(message)
      expect(calls).toEqual([])
      expect(kept).toEqual([])
    })
  })

  it('keeps a test of parts working as before: planned with its parts, run and compared', async () => {
    const context = arranging([recordedSpan('m-profile')])
    const { id: experimentId } = await context.service.open({ name: 'e' })

    // An analysis of parts without a record of them is refused exactly as before, storing nothing.
    await expect(
      context.service.plan({ experimentId, analysisId: 'a1', parts: [{ chunkId: 'c1', part: 0 }] })
    ).rejects.toThrow('The record has no analysis a1.')
    expect((await context.service.get(experimentId)).tests).toEqual([])
    expect(context.calls).toEqual([])
  })
})
