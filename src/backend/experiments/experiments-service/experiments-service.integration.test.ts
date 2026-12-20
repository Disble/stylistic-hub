import { describe, expect, it, vi } from 'vitest'
import { database, setup } from '../../adapters/openworkflow/__tests__/analysis-workflow-harness'
import { SqliteExperimentRepository } from '../../adapters/sqlite/experiment-repository'
import type { LlmPort, StructuredCallInput } from '../../ports/llm'
import type { RecordedAnalysisDetail, RecordedSpan } from '../../ports/observability-reader'
import type { Span } from '../../ports/recorder'
import { createReplay } from '../replay'
import { createExperimentsService } from './experiments-service'

/** The two parts the recorded analysis has. */
const TEXTS = ['Ayer fuistes al mercado.', 'Otro texto.']

/** The suggestion the author accepted: the one every test is about. */
const FUISTE = {
  type: 'track-change',
  context: TEXTS[0],
  anchor: 'fuistes',
  suggestedText: 'fuiste',
  justification: 'Segunda persona sin -s.',
  category: 'gramatica',
  severity: 'high'
}

/** A suggestion the author rejected. */
const MERCADO = {
  type: 'track-change',
  context: 'al mercado.',
  anchor: 'mercado',
  suggestedText: 'Mercado',
  justification: 'Mayúscula.',
  category: 'estilo',
  severity: 'low'
}

/** A model request of the record, for the part it names. */
function request(id: string, part: number | null, cost: number, input: number, output: number): RecordedSpan {
  return {
    id,
    analysisId: 'a1',
    chunkId: 'c1',
    part,
    kind: 'model',
    step: 'correction',
    cost,
    inputTokens: input,
    outputTokens: output,
    cacheReadTokens: 5,
    cacheWriteTokens: 0
  } as unknown as RecordedSpan
}

/** The tables the analyses live in, as rows, to see whether anything touched them. */
function hubTables(): unknown[] {
  return ['analysis', 'analysis_chunk', 'analysis_part', 'suggestion', 'feedback'].map((table) =>
    database().prepare(`SELECT * FROM ${table} ORDER BY rowid`).all()
  )
}

/** The whole setup: a really recorded analysis, a service over real SQLite, and records for the author and the tests. */
async function arrange(
  answer: () => unknown = () => ({ suggestions: [FUISTE], cleanPatterns: [], conventions: [] })
) {
  const author: Span[] = []
  const staticChecks = {
    languageTool: { check: async () => [] },
    echoes: { check: async () => [] },
    groups: async () => ({ spelling: true, styleHabits: false, overusedPhrases: false })
  }
  const harness = setup({
    recorder: {
      recordSpan: async (span: Span) => void author.push(span),
      recordSuggestions: async () => {},
      recordDecision: async () => {}
    },
    staticChecks
  })
  await harness.run([{ id: 'c1', parts: TEXTS }])
  const hubId = harness.analyses
    .get('a1')
    ?.chunks[0]?.suggestions.find((s) => s.type === 'track-change' && s.suggestedText === 'fuiste')
    ?.id as string
  const modelRequests = [
    request('m1', 0, 0.25, 100, 20),
    request('m2', 0, 0.1, 50, 10),
    request('m3', 1, 1, 1000, 100)
  ]
  const detail: RecordedAnalysisDetail = {
    analysisId: 'a1',
    documentKey: null,
    spans: [...(author as unknown as RecordedSpan[]), ...modelRequests],
    suggestions: [
      { id: hubId, chunkId: 'c1', part: 0, position: 0, body: FUISTE, decision: 'accept' },
      { id: 'r2', chunkId: 'c1', part: 0, position: 1, body: MERCADO, decision: 'reject' }
    ] as unknown as RecordedAnalysisDetail['suggestions']
  }
  const authorSpansBefore = author.length

  /** The tests' record, where the model below writes the request it makes, as the real adapter does. */
  const tests: Span[] = []
  const testsRecorder = {
    recordSpan: async (span: Span) => void tests.push(span),
    recordSuggestions: async () => {},
    recordDecision: async () => {}
  }
  const calls: StructuredCallInput<unknown>[] = []
  let inFlight = 0
  let mostInFlight = 0
  let gate: Promise<void> = Promise.resolve()
  const llm = {
    structuredCall: async (input: StructuredCallInput<unknown>) => {
      calls.push(input)
      inFlight += 1
      mostInFlight = Math.max(mostInFlight, inFlight)
      try {
        await gate
        await testsRecorder.recordSpan({
          id: `t-${calls.length}`,
          analysisId: input.trace?.analysisId ?? null,
          kind: 'model',
          startedAt: 'x',
          endedAt: 'y',
          cost: 0.01,
          inputTokens: 30,
          outputTokens: 4,
          cacheReadTokens: 1,
          cacheWriteTokens: 0
        })
        return input.schema.parse(answer())
      } finally {
        inFlight -= 1
      }
    }
  } as LlmPort
  const replay = createReplay({
    reader: { analysis: async () => detail },
    llm,
    recorder: testsRecorder,
    current: { genre: () => 'general', instructions: async () => undefined }
  })
  const service = createExperimentsService({
    repository: new SqliteExperimentRepository(database()),
    analyses: harness.analyses,
    reader: { analysis: async (id) => (id === 'a1' ? detail : undefined) },
    testsReader: {
      analysis: async (id) => {
        const spans = tests.filter((span) => span.analysisId === id) as unknown as RecordedSpan[]
        return spans.length ? { analysisId: id, documentKey: null, spans, suggestions: [] } : undefined
      }
    },
    replay
  })
  return {
    service,
    hubId,
    detail,
    calls,
    tests,
    author,
    authorSpansBefore,
    mostInFlight: () => mostInFlight,
    hold: () => {
      let open!: () => void
      gate = new Promise<void>((resolve) => (open = resolve))
      return open
    }
  }
}

/** Waits until the test is no longer running, and returns it as the service reads it. */
async function finished(
  service: Awaited<ReturnType<typeof arrange>>['service'],
  experimentId: string,
  id: string
) {
  await vi.waitFor(async () => {
    const found = (await service.get(experimentId)).tests.find((test) => test.id === id)
    expect(found?.state).not.toBe('running')
  })
  return (await service.get(experimentId)).tests.find((test) => test.id === id)
}
describe('experiments service', () => {
  describe('open, list and get', () => {
    it('opens an experiment with no problem, stores it and lists and reads it back', async () => {
      const { service } = await arrange()

      const opened = await service.open({ name: 'Voseo' })

      expect(opened).toMatchObject({ name: 'Voseo', state: 'open', problem: null })
      expect(await service.list()).toEqual([opened])
      expect(await service.get(opened.id)).toEqual({ ...opened, tests: [] })
    })

    it('opens an experiment from a suggestion: the hub gives its analysis and chunk, the record its part', async () => {
      const { service, hubId } = await arrange()

      const opened = await service.open({ name: 'Fuistes', suggestionId: hubId })

      expect(opened.problem).toEqual({ suggestionId: hubId, analysisId: 'a1', chunkId: 'c1', part: 0 })
    })

    it('rejects a suggestion the hub does not have as not_found, and keeps nothing', async () => {
      const { service } = await arrange()

      await expect(service.open({ name: 'x', suggestionId: 'nope' })).rejects.toMatchObject({
        name: 'Problem',
        code: 'not_found',
        message: 'The hub has no suggestion nope.'
      })
      expect(await service.list()).toEqual([])
    })

    it('rejects a suggestion the record cannot place in a part as not_found', async () => {
      const { service, hubId, detail } = await arrange()
      detail.suggestions.length = 0

      await expect(service.open({ name: 'x', suggestionId: hubId })).rejects.toMatchObject({
        name: 'Problem',
        code: 'not_found',
        message: `The record has no part for suggestion ${hubId}.`
      })
      expect(await service.list()).toEqual([])
    })

    it('rejects an experiment that does not exist', async () => {
      const { service } = await arrange()

      await expect(service.get('nope')).rejects.toThrow('No experiment nope.')
    })
  })

  describe('plan', () => {
    it('stores a planned test whose estimate is what the record holds for those parts, and launches nothing', async () => {
      const { service, calls, tests, hubId } = await arrange()
      const { id: experimentId } = await service.open({ name: 'e' })

      const planned = await service.plan({
        experimentId,
        analysisId: 'a1',
        parts: [{ chunkId: 'c1', part: 0 }],
        edits: [{ pass: 'correction', old: 'a', new: 'b' }],
        watchedSuggestionId: hubId
      })

      expect(planned).toMatchObject({
        experimentId,
        analysisId: 'a1',
        parts: [{ chunkId: 'c1', part: 0 }],
        edits: [{ pass: 'correction', old: 'a', new: 'b' }],
        watchedSuggestionId: hubId,
        state: 'planned',
        result: null,
        error: null,
        finishedAt: null,
        // Two requests of part 0: 0.25 + 0.1, and (100 + 20 + 5) + (50 + 10 + 5) tokens.
        estimate: { cost: 0.35, tokens: 190, requests: 2 }
      })
      expect((await service.get(experimentId)).tests).toEqual([planned])
      expect(calls).toEqual([])
      expect(tests).toEqual([])
    })

    it('refuses a watched suggestion that is in none of the parts to test', async () => {
      const { service, hubId } = await arrange()
      const { id: experimentId } = await service.open({ name: 'e' })
      const plan = (parts: { chunkId: string; part: number }[], watchedSuggestionId: string) =>
        service.plan({ experimentId, analysisId: 'a1', parts, watchedSuggestionId })

      await expect(plan([{ chunkId: 'c1', part: 0 }], 'nope')).rejects.toThrow(
        'Suggestion nope is in none of the parts to test.'
      )
      await expect(plan([{ chunkId: 'c1', part: 1 }], hubId)).rejects.toThrow(
        `Suggestion ${hubId} is in none of the parts to test.`
      )
      expect((await service.get(experimentId)).tests).toEqual([])
    })

    it('plans a part named twice once, so the test spends what its estimate says', async () => {
      const { service } = await arrange()
      const { id: experimentId } = await service.open({ name: 'e' })
      const part = { chunkId: 'c1', part: 0 }

      const planned = await service.plan({ experimentId, analysisId: 'a1', parts: [part, { ...part }, part] })

      expect(planned.parts).toEqual([part])
      expect(planned.estimate).toEqual({ cost: 0.35, tokens: 190, requests: 2 })
    })

    it('plans every part the record holds local steps for with `all`, storing the parts it found', async () => {
      const { service } = await arrange()
      const { id: experimentId } = await service.open({ name: 'e' })

      const planned = await service.plan({ experimentId, analysisId: 'a1', parts: 'all' })

      expect(planned.parts).toEqual([
        { chunkId: 'c1', part: 0 },
        { chunkId: 'c1', part: 1 }
      ])
      expect(planned).toMatchObject({ edits: [], watchedSuggestionId: null })
      expect(planned.estimate).toEqual({ cost: 1.35, tokens: 1295, requests: 3 })
    })

    it('counts a request the record kept no figures for as nothing, and a step of no part as no part', async () => {
      const { service, detail } = await arrange()
      const { id: experimentId } = await service.open({ name: 'e' })
      detail.spans.push(
        { id: 'm4', kind: 'model', chunkId: 'c1', part: 1 } as unknown as RecordedSpan,
        {
          id: 'l9',
          kind: 'local',
          chunkId: null,
          part: null,
          step: 'load-profile'
        } as unknown as RecordedSpan
      )

      const planned = await service.plan({ experimentId, analysisId: 'a1', parts: 'all' })

      expect(planned.parts).toEqual([
        { chunkId: 'c1', part: 0 },
        { chunkId: 'c1', part: 1 }
      ])
      expect(planned.estimate).toEqual({ cost: 1.35, tokens: 1295, requests: 4 })
    })

    it('rejects an analysis, a part or an experiment that does not exist, and stores nothing', async () => {
      const { service } = await arrange()
      const { id: experimentId } = await service.open({ name: 'e' })

      await expect(
        service.plan({ experimentId, analysisId: 'nope', parts: [{ chunkId: 'c1', part: 0 }] })
      ).rejects.toThrow('The record has no analysis nope.')
      await expect(
        service.plan({ experimentId, analysisId: 'a1', parts: [{ chunkId: 'c1', part: 7 }] })
      ).rejects.toThrow('The record has no part 7 of chunk c1 in analysis a1.')
      await expect(service.plan({ experimentId, analysisId: 'a1', parts: [] })).rejects.toThrow(
        'There are no parts to test in analysis a1.'
      )
      await expect(service.plan({ experimentId: 'nope', analysisId: 'a1', parts: 'all' })).rejects.toThrow(
        'No experiment nope.'
      )
      expect((await service.get(experimentId)).tests).toEqual([])
    })
  })

  describe('run', () => {
    /** An experiment with one test planned for the parts given, ready to run. */
    async function planned(
      context: Awaited<ReturnType<typeof arrange>>,
      parts: 'all' | [number] = [0],
      watchedSuggestionId?: string
    ) {
      const { id: experimentId } = await context.service.open({ name: 'e' })
      const test = await context.service.plan({
        experimentId,
        analysisId: 'a1',
        parts: parts === 'all' ? 'all' : parts.map((part) => ({ chunkId: 'c1', part })),
        ...(watchedSuggestionId && { watchedSuggestionId })
      })
      return { experimentId, test }
    }

    it('returns the test running at once, then stores the comparison and what the test spent', async () => {
      const context = await arrange()
      const { experimentId, test } = await planned(context)
      const release = context.hold()

      const running = await context.service.run(test.id)

      expect(running).toMatchObject({ id: test.id, state: 'running', result: null, finishedAt: null })
      expect((await context.service.get(experimentId)).tests[0]?.state).toBe('running')
      release()
      const done = await finished(context.service, experimentId, test.id)
      expect(done).toMatchObject({ state: 'done', error: null, finishedAt: expect.any(String) })
      expect(done?.result?.parts).toEqual([
        {
          chunkId: 'c1',
          part: 0,
          fromCurrent: [],
          comparison: expect.objectContaining({
            watched: null,
            accepted: 1,
            acceptedLost: 0,
            sameReplacement: 1,
            rejected: 1,
            rejectedBack: 0,
            totalBefore: 2,
            totalNow: 1,
            added: []
          })
        }
      ])
      // The test's own record: one request of 0.01 and 30 + 4 + 1 tokens; its local steps are not requests.
      expect(done?.result).toMatchObject({ cost: 0.01, tokens: 35, requests: 1 })
      expect(context.calls.map((call) => call.trace?.analysisId)).toEqual([test.id])
      expect(context.tests.every((span) => span.analysisId === test.id)).toBe(true)
    })

    it('counts the accepted a change loses', async () => {
      const context = await arrange(() => ({ suggestions: [], cleanPatterns: [], conventions: [] }))
      const { experimentId, test } = await planned(context)

      await context.service.run(test.id)

      const done = await finished(context.service, experimentId, test.id)
      expect(done?.result?.parts[0]?.comparison).toMatchObject({ accepted: 1, acceptedLost: 1, totalNow: 0 })
    })

    it('reports the watched suggestion apart, on the part it belongs to only', async () => {
      const context = await arrange()
      const { experimentId, test } = await planned(context, 'all', context.hubId)

      await context.service.run(test.id)

      const parts = (await finished(context.service, experimentId, test.id))?.result?.parts
      expect(parts?.map((part) => part.comparison.watched)).toEqual([
        { repeated: true, sameReplacement: true },
        null
      ])
      expect(parts?.[0]?.comparison).toMatchObject({ accepted: 0, rejected: 1 })
    })

    it('runs the parts in parallel, and sums what the whole test spent', async () => {
      const context = await arrange()
      const { experimentId, test } = await planned(context, 'all')
      const release = context.hold()

      await context.service.run(test.id)
      await vi.waitFor(() => expect(context.calls).toHaveLength(2))
      release()

      const done = await finished(context.service, experimentId, test.id)
      expect(context.mostInFlight()).toBe(2)
      expect(done?.result?.parts.map((part) => part.part)).toEqual([0, 1])
      expect(done?.result).toMatchObject({ cost: 0.02, tokens: 70, requests: 2 })
    })

    it('fails the test with the error, once, and retries nothing', async () => {
      const context = await arrange(() => {
        throw new Error('The model request failed: 529 overloaded')
      })
      const { experimentId, test } = await planned(context)

      const running = await context.service.run(test.id)

      expect(running.state).toBe('running')
      const failed = await finished(context.service, experimentId, test.id)
      expect(failed).toMatchObject({ state: 'failed', result: null, finishedAt: expect.any(String) })
      expect(failed?.error).toContain('The model request failed: 529 overloaded')
      expect(context.calls).toHaveLength(1)
    })

    it('fails a test whose analysis the record no longer holds', async () => {
      const context = await arrange()
      const { experimentId, test } = await planned(context)
      context.detail.analysisId = 'gone'
      context.detail.spans.length = 0

      await context.service.run(test.id)

      const failed = await finished(context.service, experimentId, test.id)
      expect(failed?.state).toBe('failed')
      expect(failed?.error).toContain('The record does not hold every step of part 0 of chunk c1')
    })

    it('runs only a planned test, once', async () => {
      const context = await arrange()
      const { experimentId, test } = await planned(context)
      const release = context.hold()
      await context.service.run(test.id)

      await expect(context.service.run(test.id)).rejects.toThrow(
        `Test ${test.id} was already run. Repeat it instead.`
      )
      release()
      await finished(context.service, experimentId, test.id)
      await expect(context.service.run(test.id)).rejects.toThrow('was already run')
      await expect(context.service.run('nope')).rejects.toThrow('No test nope.')
      expect(context.calls).toHaveLength(1)
    })

    it('leaves the author’s record and the hub’s analyses exactly as they were', async () => {
      const context = await arrange()
      const { experimentId, test } = await planned(context, 'all')
      const tablesBefore = hubTables()

      await context.service.run(test.id)
      const done = await finished(context.service, experimentId, test.id)

      expect(done?.state).toBe('done')
      expect(context.tests.length).toBeGreaterThan(0)
      expect(context.author).toHaveLength(context.authorSpansBefore)
      expect(hubTables()).toEqual(tablesBefore)
    })
  })

  describe('repeat', () => {
    it('plans a new test with the same definition and a fresh estimate, leaving the first as it was', async () => {
      const context = await arrange()
      const { id: experimentId } = await context.service.open({ name: 'e' })
      const first = await context.service.plan({
        experimentId,
        analysisId: 'a1',
        parts: [{ chunkId: 'c1', part: 0 }],
        edits: [{ pass: 'correction', old: 'a', new: 'b' }],
        watchedSuggestionId: context.hubId
      })
      await context.service.run(first.id)
      const done = await finished(context.service, experimentId, first.id)
      const request = context.detail.spans.find((span) => span.id === 'm1')
      if (request) request.cost = 0.5

      const again = await context.service.repeat(first.id)

      expect(again.id).not.toBe(first.id)
      expect(again).toMatchObject({
        experimentId,
        analysisId: 'a1',
        parts: first.parts,
        edits: first.edits,
        watchedSuggestionId: context.hubId,
        state: 'planned',
        result: null,
        estimate: { cost: 0.6, tokens: 190, requests: 2 }
      })
      expect((await context.service.get(experimentId)).tests).toEqual([done, again])
      expect(context.calls).toHaveLength(1)
    })

    it('rejects a test that does not exist', async () => {
      const { service } = await arrange()

      await expect(service.repeat('nope')).rejects.toThrow('No test nope.')
    })
  })

  describe('record', () => {
    it("gives what the tests' record kept of a finished test, under the test's id", async () => {
      const context = await arrange()
      const { id: experimentId } = await context.service.open({ name: 'e' })
      const test = await context.service.plan({
        experimentId,
        analysisId: 'a1',
        parts: [{ chunkId: 'c1', part: 0 }]
      })
      await context.service.run(test.id)
      await finished(context.service, experimentId, test.id)

      const record = await context.service.record(test.id)

      expect(record.analysisId).toBe(test.id)
      expect(record.spans.length).toBeGreaterThan(0)
      expect(record.spans.every((span) => span.analysisId === test.id)).toBe(true)
    })
  })

  describe('close', () => {
    it('still takes a new test once closed: closing marks the experiment done, it is not a lock', async () => {
      const { service } = await arrange()
      const { id } = await service.open({ name: 'e' })
      await service.close(id)

      const test = await service.plan({
        experimentId: id,
        analysisId: 'a1',
        parts: [{ chunkId: 'c1', part: 0 }]
      })

      expect(test).toMatchObject({ experimentId: id, state: 'planned' })
      expect((await service.get(id)).state).toBe('closed')
    })
  })
})
