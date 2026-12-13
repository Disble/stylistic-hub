import { buildProfileProposalPrompt } from '../../analysis/prompts/profile-proposal.prompt'
import { DOCUMENT_PROFILE_AGENT_INSTRUCTIONS } from '../../analysis/prompts/document-profile-agent.prompt'
import { Problem } from '../../analysis/errors'
import { updateDocumentStyleProfileResultSchema } from '../../analysis/schemas'
import { PIPELINE_STEP } from '../../pipeline/pipeline-catalog'
import type { LlmProgress } from '../../ports/llm'
import { eventOf, withImagesNote } from './profile-proposal.helpers'
import type {
  ProfileProposal,
  ProfileProposalRequest,
  ProfileProposerDeps,
  ProposalRun,
  ProposeOptions
} from './profile-proposal.types'

/**
 * Proposes a revision of a document's style profile from a request in words, with one model call and
 * no write: the user keeps or discards the proposal, and only saving the profile stores anything. While
 * the call runs it reports the stage it is really in, from the model's own events.
 */
export function createProfileProposer({ documents, llm, readiness }: ProfileProposerDeps) {
  /**
   * Checks what a proposal needs (the document exists, a model is chosen) and returns the run, so a caller
   * that streams can refuse with an ordinary error before it opens a stream.
   */
  async function prepare(documentKey: string): Promise<ProposalRun> {
    if (!documents.get(documentKey)) {
      throw new Problem('not_found', `No document ${documentKey}: it has not been analyzed yet.`)
    }
    const state = await readiness()
    if (!state.ready) throw new Problem('no_model', state.reason)

    return async ({ markdown, request, images }: ProfileProposalRequest, options: ProposeOptions = {}) => {
      const { onEvent, signal } = options
      onEvent?.({ type: 'stage', stage: 'reading' })
      const prompt = withImagesNote(
        buildProfileProposalPrompt({ documentKey, markdown, request }),
        images?.length ?? 0
      )
      onEvent?.({ type: 'stage', stage: 'waiting' })
      const result = await llm.structuredCall({
        system: DOCUMENT_PROFILE_AGENT_INSTRUCTIONS,
        prompt,
        schema: updateDocumentStyleProfileResultSchema,
        temperature: 0,
        step: PIPELINE_STEP.profileChat,
        ...(images?.length ? { images } : {}),
        ...(signal ? { signal } : {}),
        ...(onEvent ? { onProgress: (progress: LlmProgress) => onEvent(eventOf(progress)) } : {})
      })
      return { markdown: result.profileMarkdown, summary: result.changeSummary } satisfies ProfileProposal
    }
  }

  return {
    prepare,
    /** Whether the chosen model reads images, for a caller that refuses them before it opens a stream. */
    imageSupport: () => llm.imageSupport(PIPELINE_STEP.profileChat),
    /** The revised Markdown and a summary of what changed, or why nothing did. */
    async propose(
      documentKey: string,
      request: ProfileProposalRequest,
      options?: ProposeOptions
    ): Promise<ProfileProposal> {
      return (await prepare(documentKey))(request, options)
    }
  }
}
