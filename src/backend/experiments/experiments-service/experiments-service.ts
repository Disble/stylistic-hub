import { randomUUID } from 'node:crypto'
import { messageOf, Problem } from '../../analysis/errors'
import type { Experiment, ExperimentTest, PartResult, TestResult } from '../../ports/experiment-repository'
import { compare } from '../comparison'
import { ReplayError } from '../replay/replay.errors'
import { provenanceOf, recordedPart, replayableSpan, spanTexts, stepEdits } from '../replay/replay.helpers'
import {
  decidedSuggestions,
  recordedParts,
  uniqueParts,
  usageOf,
  usageOfParts
} from './experiments-service.helpers'
import type {
  ExperimentsService,
  ExperimentsServiceDeps,
  PartPlanInput,
  SpanPlanInput
} from './experiments-service.types'

/**
 * Experiments over the hub's store, the author's record and a replay. It plans a test from what the author's
 * record holds, runs it only when asked, and keeps its result so the test can be read later or repeated.
 */
export function createExperimentsService({
  repository,
  analyses,
  reader,
  testsReader,
  replay
}: ExperimentsServiceDeps): ExperimentsService {
  /** Stores a planned test of parts of a recorded analysis, with the estimate the record holds for them. */
  async function planParts({
    experimentId,
    analysisId,
    parts,
    edits = [],
    watchedSuggestionId,
    expects
  }: PartPlanInput): Promise<ExperimentTest> {
    const detail = await reader.analysis(analysisId)
    if (!detail) throw new Error(`The record has no analysis ${analysisId}.`)
    const held = recordedParts(detail)
    const chosen = parts === 'all' ? held : uniqueParts(parts)
    for (const { chunkId, part } of chosen) {
      if (!held.some((ref) => ref.chunkId === chunkId && ref.part === part))
        throw new Error(`The record has no part ${part} of chunk ${chunkId} in analysis ${analysisId}.`)
    }
    if (chosen.length === 0) throw new Error(`There are no parts to test in analysis ${analysisId}.`)
    // A watched suggestion outside the parts to test would be reported as no watched point at all.
    const watched = detail.suggestions.find((suggestion) => suggestion.id === watchedSuggestionId)
    if (
      watchedSuggestionId !== undefined &&
      !chosen.some((ref) => ref.chunkId === watched?.chunkId && ref.part === watched.part)
    )
      throw new Error(`Suggestion ${watchedSuggestionId} is in none of the parts to test.`)
    return repository.addTest({
      id: randomUUID(),
      experimentId,
      analysisId,
      parts: chosen,
      edits,
      watchedSuggestionId: watchedSuggestionId ?? null,
      expects: expects ?? null,
      estimate: usageOfParts(detail, chosen)
    })
  }

  /**
   * Stores a planned test of one recorded model step, with the estimate the record holds for it and the edits
   * applied to its recorded text. Launches nothing: a step the record cannot send again rejects before storing.
   */
  async function planSpan({
    experimentId,
    spanId,
    edits = [],
    expects
  }: SpanPlanInput): Promise<ExperimentTest> {
    const target = replayableSpan(await reader.span(spanId), spanId)
    // An edit that matches nothing is refused here, before a test could spend on a change never made.
    spanTexts(target, edits)
    return repository.addTest({
      id: randomUUID(),
      experimentId,
      analysisId: target.analysisId ?? '',
      parts: [],
      spanId,
      edits: stepEdits(target.step, edits),
      watchedSuggestionId: null,
      expects: expects ?? null,
      estimate: usageOf([target])
    })
  }

  /** Sends the recorded step of a test of one step again and stores its answer before and after, and what it spent. */
  async function spanResultOf(test: ExperimentTest, spanId: string): Promise<TestResult> {
    const replayed = await replay.span({ testId: test.id, spanId, edits: test.edits })
    const spans = (await testsReader.analysis(test.id))?.spans ?? []
    return {
      parts: [],
      ...usageOf(spans),
      span: {
        spanId,
        step: replayed.step,
        before: replayed.before,
        after: replayed.after,
        provenance: {
          recorded: replayed.recorded,
          replay: provenanceOf(spans.find((span) => span.kind === 'model'))
        }
      }
    }
  }

  /** Replays each part of a test, compares it with the recorded one and adds up what the test spent. */
  async function resultOf(test: ExperimentTest): Promise<TestResult> {
    if (test.spanId !== undefined) return spanResultOf(test, test.spanId)
    const detail = await reader.analysis(test.analysisId)
    if (!detail) throw new Error(`The record has no analysis ${test.analysisId}.`)
    const parts: PartResult[] = await Promise.all(
      test.parts.map(async (ref) => {
        const replayed = await replay.part({
          testId: test.id,
          analysisId: test.analysisId,
          ...ref,
          edits: test.edits
        })
        const before = decidedSuggestions(detail, ref)
        const watchedId = before.find(({ id }) => id === test.watchedSuggestionId)?.id
        const comparison = compare({
          text: recordedPart(detail, ref.chunkId, ref.part).text,
          before,
          now: replayed.suggestions,
          ...(watchedId && { watchedId })
        })
        return { ...ref, comparison, fromCurrent: replayed.fromCurrent }
      })
    )
    const spent = usageOf((await testsReader.analysis(test.id))?.spans ?? [])
    return { parts, ...spent }
  }

  /** Runs a started test to its end and stores how it ended. Never rejects. */
  async function execute(test: ExperimentTest): Promise<void> {
    try {
      repository.finish(test.id, await resultOf(test))
    } catch (error) {
      repository.fail(test.id, messageOf(error))
    }
  }

  const service: ExperimentsService = {
    async open({ name, suggestionId, question }) {
      const id = randomUUID()
      if (suggestionId === undefined) return repository.create({ id, name, problem: null, question })
      const stored = analyses.suggestion(suggestionId)
      if (!stored) throw new Problem('not_found', `The hub has no suggestion ${suggestionId}.`)
      // The hub database does not keep the part of a suggestion; the record does.
      const part = (await reader.analysis(stored.analysisId))?.suggestions.find(
        (suggestion) => suggestion.id === suggestionId
      )?.part
      if (part === undefined)
        throw new Problem('not_found', `The record has no part for suggestion ${suggestionId}.`)
      const { analysisId, chunkId } = stored
      return repository.create({ id, name, problem: { suggestionId, analysisId, chunkId, part }, question })
    },

    async setQuestion({ experimentId, question }) {
      if (!repository.setQuestion(experimentId, question))
        throw new Problem('not_found', `No experiment ${experimentId}.`)
      return repository.get(experimentId) as Experiment
    },

    async list() {
      return repository.list()
    },

    async get(id) {
      const experiment = repository.get(id)
      if (!experiment) throw new Problem('not_found', `No experiment ${id}.`)
      return { ...experiment, tests: repository.tests(id) }
    },

    async plan(input) {
      if (!repository.get(input.experimentId))
        throw new Problem('not_found', `No experiment ${input.experimentId}.`)
      return input.spanId !== undefined ? planSpan(input) : planParts(input)
    },

    async run(testId) {
      if (!repository.test(testId)) throw new Problem('not_found', `No test ${testId}.`)
      if (!repository.start(testId))
        throw new Problem('conflict', `Test ${testId} was already run. Repeat it instead.`)
      const running = repository.test(testId) as ExperimentTest
      // In the background: the caller has its answer. A store that fails here has nobody left to tell.
      void execute(running).catch(() => undefined)
      return running
    },

    async close(id) {
      if (!repository.get(id)) throw new Problem('not_found', `No experiment ${id}.`)
      if (!repository.close(id)) throw new Problem('conflict', `Experiment ${id} is already closed.`)
      return service.get(id)
    },

    async record(testId) {
      if (!repository.test(testId)) throw new Problem('not_found', `No test ${testId}.`)
      return (
        (await testsReader.analysis(testId)) ?? {
          analysisId: testId,
          documentKey: null,
          spans: [],
          suggestions: []
        }
      )
    },

    async recordedStepText(spanId, text) {
      const target = replayableSpan(await reader.span(spanId), spanId)
      if (target.analysisId !== null)
        throw new ReplayError(
          `Step ${spanId} belongs to analysis ${target.analysisId}: read it with analysisId, this spanId and the text.`
        )
      // `replayableSpan` already refused a step whose answer the record did not keep, so the text is there.
      return target[text] as string
    },

    async repeat(testId) {
      const test = repository.test(testId)
      if (!test) throw new Problem('not_found', `No test ${testId}.`)
      if (test.spanId !== undefined)
        return service.plan({
          experimentId: test.experimentId,
          spanId: test.spanId,
          edits: test.edits,
          ...(test.expects !== null && { expects: test.expects })
        })
      return service.plan({
        experimentId: test.experimentId,
        analysisId: test.analysisId,
        parts: test.parts,
        edits: test.edits,
        ...(test.watchedSuggestionId && { watchedSuggestionId: test.watchedSuggestionId }),
        ...(test.expects !== null && { expects: test.expects })
      })
    }
  }
  return service
}
