import { analyzePartWorkflow, type PartInput, type PartOutput } from '../../analysis/analysis-workflow'
import { PIPELINE_STEP } from '../../pipeline/pipeline-catalog'
import type { DocumentRepository } from '../../ports/document-repository'
import type { ProfileUpdater } from '../../profile/profile-updater'
import { DEFAULT_GENRE } from '../../profile/document-context'
import { INLINE, SPAN_SCHEMAS } from './replay.constants'
import { ReplayError } from './replay.errors'
import {
  provenanceOf,
  recordedChecks,
  recordedPart,
  replayableSpan,
  spanTexts,
  throwawayAnalyses,
  withEdits
} from './replay.helpers'
import type {
  Replay,
  ReplayDeps,
  ReplayRequest,
  ReplayResult,
  SpanReplayRequest,
  SpanReplayResult
} from './replay.types'

/**
 * Corrects a recorded part again, with the code the hub is running, and sends one recorded model request of a
 * catalogued step again. Everything the part read from outside on the day of its analysis (its text, profile,
 * static findings, genre and correction instructions) comes from the record, through the dependencies the
 * workflow already takes; a step that is sent again keeps its own recorded system text and prompt. It writes
 * nothing to the hub database: its model requests, steps and suggestions go to the tests' record, under the
 * test's id.
 */
export function createReplay({ reader, llm, recorder, current }: ReplayDeps): Replay {
  return {
    async part({ testId, analysisId, chunkId, part, edits = [] }: ReplayRequest): Promise<ReplayResult> {
      const detail = await reader.analysis(analysisId)
      if (!detail) throw new ReplayError(`The record has no analysis ${analysisId}.`)
      const kept = recordedPart(detail, chunkId, part)
      const fromCurrent: ReplayResult['fromCurrent'] = []
      if (kept.genre === undefined) fromCurrent.push('genre')
      if (kept.instructions === undefined) fromCurrent.push('instructions')
      const instructions =
        kept.instructions === undefined ? await current.instructions() : (kept.instructions ?? undefined)

      // The preference pass runs only with instructions: an edit for it would be dropped and the test
      // would end as if the change had been tried.
      if (instructions === undefined && edits.some((edit) => edit.pass === 'instructions'))
        throw new ReplayError(
          `Part ${part} of chunk ${chunkId} runs no instructions pass, so an edit for it cannot apply.`
        )

      const body = analyzePartWorkflow({
        llm: withEdits(llm, edits),
        documents: { resolve: () => ({ profileMarkdown: kept.profile }) } as unknown as DocumentRepository,
        analyses: throwawayAnalyses(),
        // The part workflow never updates the profile.
        profile: undefined as unknown as ProfileUpdater,
        correctionInstructions: async () => instructions,
        staticChecks: recordedChecks(kept.findings),
        recorder
      })
      const input: PartInput = {
        analysisId: testId,
        documentId: kept.documentKey ?? '',
        genre: kept.genre ?? current.genre(kept.documentKey) ?? DEFAULT_GENRE,
        chunkId,
        part,
        text: kept.text
      }
      const output = (await body(input, INLINE, { id: testId })) as PartOutput
      return { suggestions: output?.suggestions ?? [], fromCurrent }
    },

    async span({ testId, spanId, edits = [] }: SpanReplayRequest): Promise<SpanReplayResult> {
      const target = replayableSpan(await reader.span(spanId), spanId)
      const { system, prompt } = spanTexts(target, edits)
      const answer = await llm.structuredCall({
        system,
        prompt,
        schema: SPAN_SCHEMAS[target.step],
        step: target.step,
        trace: { analysisId: testId, documentKey: target.documentKey ?? '' },
        ...(target.step === PIPELINE_STEP.profileChat ? { temperature: 0 } : {})
      })
      return {
        before: target.answer,
        after: answer as Record<string, unknown>,
        step: target.step,
        recorded: provenanceOf(target)
      }
    }
  }
}
