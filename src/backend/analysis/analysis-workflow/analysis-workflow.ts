import { PIPELINE_STEP } from '../../pipeline/pipeline-catalog'
import type { WorkflowBody } from '../../ports/workflow-engine'
import type { AnalysisPass, AnalysisSection } from '../analysis'
import { sectionOf } from '../analysis-progress'
import { normalizeWorkflowOutput } from '../normalize'
import { placeable } from '../placement'
import { passThroughSuggestions, runStaticCheck } from '../static-findings'
import { buildUpdateProfilePrompt, countProfileCorrectionPatternsWords } from '../profile-update'
import { buildPrompt } from '../prompts/correct-text.prompt'
import { DOCUMENT_PROFILE_AGENT_INSTRUCTIONS } from '../prompts/document-profile-agent.prompt'
import { buildPreferenceGuidedCorrectionPrompt } from '../prompts/preference-guided-correction.prompt'
import { STYLISTIC_AGENT_INSTRUCTIONS } from '../prompts/stylistic-agent.prompt'
import {
  portableStylisticWorkflowOutputSchema,
  updateDocumentStyleProfileResultSchema,
  type StylisticWorkflowInput,
  type StylisticWorkflowOutput
} from '../schemas'
import {
  PART_WORKFLOW,
  PASS_STEP,
  PROFILE_WORKFLOW,
  STATIC_CHECK_PROGRESS
} from './analysis-workflow.constants'
import type {
  AnalysisInput,
  AnalysisWorkflowDeps,
  PartInput,
  PartOutput,
  ProfileInput
} from './analysis-workflow.types'

/**
 * Corrects one part with stylistics-backend's prompts and steps: the static checks, whose findings
 * only hint the integrated correction, an optional pass guided by the
 * user's preferences, then the integrated correction. It reads the profile but never writes it;
 * the analysis updates the profile once, from every part.
 */
export function analyzePartWorkflow({
  llm,
  documents,
  analyses,
  correctionInstructions,
  staticChecks
}: AnalysisWorkflowDeps): WorkflowBody {
  /**
   * One correction call of the stylistic agent: deterministic, normalized output. The part's live
   * progress starts at reading, as some providers send no thinking events, then follows the model.
   */
  const correct = async (
    { analysisId, chunkId, part }: PartInput,
    pass: AnalysisPass,
    prompt: string
  ): Promise<StylisticWorkflowOutput> => {
    let current: AnalysisSection = 'reading'
    analyses.setProgress(analysisId, chunkId, part, { pass, section: current })
    return normalizeWorkflowOutput(
      await llm.structuredCall({
        system: STYLISTIC_AGENT_INSTRUCTIONS,
        prompt,
        schema: portableStylisticWorkflowOutputSchema,
        temperature: 0,
        step: PASS_STEP[pass],
        // Thinking deltas arrive by the hundred; only a new section is worth recording.
        onProgress: (progress) => {
          const section = sectionOf(progress)
          if (section === current) return
          current = section
          analyses.setProgress(analysisId, chunkId, part, { pass, section })
        }
      })
    )
  }

  return async (raw, step): Promise<PartOutput> => {
    const input = raw as PartInput
    const started = await step.run('start', async () => analyses.startChunk(input.analysisId, input.chunkId))
    if (!started) return null

    const profile = await step.run(
      'load-profile',
      async () => documents.resolve({ documentKey: input.documentId }).profileMarkdown
    )
    // A run persisted before this step existed has no stored result under this name, so the step runs
    // and records on replay; the correction call hints at the findings, and the steps after it keep
    // their stored outputs, which name no finding, so such a run applies none.
    const findings = await step.run('static-check', async () => {
      analyses.setProgress(input.analysisId, input.chunkId, input.part, STATIC_CHECK_PROGRESS)
      return runStaticCheck(input.text, staticChecks)
    })

    const request: StylisticWorkflowInput = {
      text: input.text,
      documentUuid: input.documentId,
      genero: input.genre
    }

    const previousCorrection = await step.run('preference-guided-correction', async () => {
      const instructions = await correctionInstructions()
      if (!instructions) return null
      return correct(
        input,
        'instructions',
        buildPreferenceGuidedCorrectionPrompt(request, profile, instructions)
      )
    })

    // The instructions are read again here, not returned by the preference step: a run persisted
    // before this change replays that step's stored output, whose shape must stay the same.
    const output = await step.run('correct-text', async () =>
      correct(
        input,
        'correction',
        buildPrompt(request, profile, previousCorrection, await correctionInstructions(), findings)
      )
    )

    return step.run('save', async () => {
      // The passed findings come after the model's suggestions, so `placeable` keeps the model's
      // where they overlap; an output stored before findings existed names none.
      const { suggestions, dropped } = placeable(input.text, [
        ...output.suggestions,
        ...passThroughSuggestions(input.text, findings, output.passThrough)
      ])
      analyses.clearProgress(input.analysisId, input.chunkId, input.part)
      analyses.completePart(input.analysisId, input.chunkId, input.part, suggestions, dropped)
      // A correction stored before the corrector reported conventions replays without them.
      const conventions = (output as Partial<StylisticWorkflowOutput>).conventions ?? []
      return { suggestions, cleanPatterns: output.cleanPatterns, conventions }
    })
  }
}

/**
 * Updates the document's profile once from a whole analysis, under the document's profile lock so
 * that no other analysis or feedback writes in between. It runs after the analysis settled, in the
 * background of the add-in's results; a canceled analysis learns nothing.
 */
export function updateProfileWorkflow({ llm, analyses, profile }: AnalysisWorkflowDeps): WorkflowBody {
  return async (raw, step) => {
    const { analysisId, documentId, suggestions, cleanPatterns, conventions = [] } = raw as ProfileInput
    await step.run('update-profile', async () => {
      const status = analyses.get(analysisId)?.status
      if (status === undefined || status === 'canceled') return
      if (suggestions.length === 0 && cleanPatterns.length === 0 && conventions.length === 0) {
        analyses.setProfile(analysisId, 'unchanged')
        return
      }
      const changed = await profile.update(documentId, async (current) => {
        const updated = await llm.structuredCall({
          system: DOCUMENT_PROFILE_AGENT_INSTRUCTIONS,
          prompt: buildUpdateProfilePrompt({
            documentKey: documentId,
            currentProfileMarkdown: current,
            correctionPatternsWordCount: countProfileCorrectionPatternsWords(current),
            suggestions,
            cleanPatterns,
            conventions
          }),
          schema: updateDocumentStyleProfileResultSchema,
          step: PIPELINE_STEP.profileUpdate
        })
        return updated.profileMarkdown
      })
      analyses.setProfile(analysisId, changed ? 'updated' : 'unchanged')
    })
  }
}

/**
 * Runs every part of an analysis as a child workflow, in parallel, and records a part that failed
 * for good on its chunk while the others go on. Then it settles the analysis, so the add-in has its
 * suggestions at once, and updates the document's profile once from all the parts, as another
 * child. When the profile update fails for good, the suggestions stand and only the profile is
 * marked failed.
 */
export function analysisWorkflow({ analyses }: AnalysisWorkflowDeps): WorkflowBody {
  return async (raw, step) => {
    const input = raw as AnalysisInput
    const { analysisId, documentId } = input

    const outputs = await Promise.all(
      input.chunks.flatMap((chunk, c) =>
        chunk.parts.map(async (text, part): Promise<PartOutput> => {
          const name = `chunk-${c}-part-${part}`
          const partInput: PartInput = {
            analysisId,
            documentId,
            genre: input.genre,
            chunkId: chunk.id,
            part,
            text
          }
          const result = await step.child<PartOutput>(PART_WORKFLOW, partInput, name)
          if (result.ok) return result.value
          await step.run(`${name}-failed`, async () => {
            analyses.clearProgress(analysisId, chunk.id, part)
            analyses.failChunk(analysisId, chunk.id, result.error)
          })
          return null
        })
      )
    )
    const done = outputs.filter((output) => output !== null)
    const learn: ProfileInput = {
      analysisId,
      documentId,
      suggestions: done.flatMap((output) => output.suggestions),
      cleanPatterns: done.flatMap((output) => output.cleanPatterns),
      conventions: done.flatMap((output) => output.conventions ?? [])
    }

    await step.run('finish', async () => {
      analyses.finish(analysisId)
    })

    const updated = await step.child(PROFILE_WORKFLOW, learn, 'update-profile')
    if (!updated.ok) await step.run('profile-failed', async () => analyses.setProfile(analysisId, 'failed'))
  }
}
