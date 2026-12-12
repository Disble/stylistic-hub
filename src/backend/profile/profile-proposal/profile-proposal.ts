import { buildProfileProposalPrompt } from '../../analysis/prompts/profile-proposal.prompt'
import { DOCUMENT_PROFILE_AGENT_INSTRUCTIONS } from '../../analysis/prompts/document-profile-agent.prompt'
import { Problem } from '../../analysis/errors'
import { updateDocumentStyleProfileResultSchema } from '../../analysis/schemas'
import type { ProfileProposal, ProfileProposalRequest, ProfileProposerDeps } from './profile-proposal.types'

/**
 * Proposes a revision of a document's style profile from a request in words, with one model call and
 * no write: the user keeps or discards the proposal, and only saving the profile stores anything.
 */
export function createProfileProposer({ documents, llm, readiness }: ProfileProposerDeps) {
  return {
    /** The revised Markdown and a summary of what changed, or why nothing did. */
    async propose(
      documentKey: string,
      { markdown, request }: ProfileProposalRequest
    ): Promise<ProfileProposal> {
      if (!documents.get(documentKey)) {
        throw new Problem('not_found', `No document ${documentKey}: it has not been analyzed yet.`)
      }
      const state = await readiness()
      if (!state.ready) throw new Problem('no_model', state.reason)
      const result = await llm.structuredCall({
        system: DOCUMENT_PROFILE_AGENT_INSTRUCTIONS,
        prompt: buildProfileProposalPrompt({ documentKey, markdown, request }),
        schema: updateDocumentStyleProfileResultSchema,
        temperature: 0
      })
      return { markdown: result.profileMarkdown, summary: result.changeSummary }
    }
  }
}
