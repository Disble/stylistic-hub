import type { WorkflowBody } from '../../ports/workflow-engine'
import { normalizeWorkflowOutput } from '../normalize'
import { placeable } from '../placement'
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
import { PART_WORKFLOW, PROFILE_WORKFLOW } from './analysis-workflow.constants'
import type {
  AnalysisInput,
  AnalysisWorkflowDeps,
  PartInput,
  PartOutput,
  ProfileInput
} from './analysis-workflow.types'

/**
 * Corrects one part with stylistics-backend's prompts and steps: an optional pass guided by the
 * user's preferences, then the integrated correction. It reads the profile but never writes it;
 * the analysis updates the profile once, from every part.
 */
export function analyzePartWorkflow({
  llm,
  documents,
  analyses,
  correctionInstructions
}: AnalysisWorkflowDeps): WorkflowBody {
  /** One correction call of the stylistic agent: deterministic, normalized output. */
  const correct = async (prompt: string): Promise<StylisticWorkflowOutput> =>
    normalizeWorkflowOutput(
      await llm.structuredCall({
        system: STYLISTIC_AGENT_INSTRUCTIONS,
        prompt,
        schema: portableStylisticWorkflowOutputSchema,
        temperature: 0
      })
    )

  return async (raw, step): Promise<PartOutput> => {
    const input = raw as PartInput
    const started = await step.run('start', async () => analyses.startChunk(input.analysisId, input.chunkId))
    if (!started) return null

    const profile = await step.run(
      'load-profile',
      async () => documents.resolve({ documentKey: input.documentId }).profileMarkdown
    )
    const request: StylisticWorkflowInput = {
      text: input.text,
      documentUuid: input.documentId,
      genero: input.genre
    }

    const previousCorrection = await step.run('preference-guided-correction', async () => {
      const instructions = await correctionInstructions()
      if (!instructions) return null
      return correct(buildPreferenceGuidedCorrectionPrompt(request, profile, instructions))
    })

    // The instructions are read again here, not returned by the preference step: a run persisted
    // before this change replays that step's stored output, whose shape must stay the same.
    const output = await step.run('correct-text', async () =>
      correct(buildPrompt(request, profile, previousCorrection, await correctionInstructions()))
    )

    return step.run('save', async () => {
      const { suggestions, dropped } = placeable(input.text, output.suggestions)
      analyses.completePart(input.analysisId, input.chunkId, input.part, suggestions, dropped)
      // A correction stored before the corrector reported conventions replays without them.
      const conventions = (output as Partial<StylisticWorkflowOutput>).conventions ?? []
      return { suggestions, cleanPatterns: output.cleanPatterns, conventions }
    })
  }
}

/**
 * Updates the document's profile once from a whole analysis, under the document's profile lock so
 * that no other analysis or feedback writes in between; a canceled analysis learns nothing.
 */
export function updateProfileWorkflow({ llm, analyses, profile }: AnalysisWorkflowDeps): WorkflowBody {
  return async (raw, step) => {
    const { analysisId, documentId, suggestions, cleanPatterns, conventions = [] } = raw as ProfileInput
    await step.run('update-profile', async () => {
      if (analyses.get(analysisId)?.status !== 'running') return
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
          schema: updateDocumentStyleProfileResultSchema
        })
        return updated.profileMarkdown
      })
      analyses.setProfile(analysisId, changed ? 'updated' : 'unchanged')
    })
  }
}

/**
 * Runs every part of an analysis as a child workflow, in parallel, and records a part that failed
 * for good on its chunk while the others go on. Then it updates the document's profile once from
 * all the parts, as another child, and settles the analysis. When the profile update fails for
 * good, the suggestions stand and only the profile is marked failed.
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
          await step.run(`${name}-failed`, async () => analyses.failChunk(analysisId, chunk.id, result.error))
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

    const updated = await step.child(PROFILE_WORKFLOW, learn, 'update-profile')
    if (!updated.ok) await step.run('profile-failed', async () => analyses.setProfile(analysisId, 'failed'))

    await step.run('finish', async () => {
      analyses.finish(analysisId)
    })
  }
}
