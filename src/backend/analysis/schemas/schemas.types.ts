import type { z } from 'zod'
import type { DocumentGenre } from '../../profile/document-context'
import type {
  portableStylisticSuggestionSchema,
  stylisticSuggestionSchema,
  stylisticWorkflowOutputSchema
} from './schemas.schema'

/** What the correction prompts read of the text to correct. */
export interface StylisticWorkflowInput {
  text: string
  documentUuid: string
  genero: DocumentGenre
}
/** The normalized correction result. */
export type StylisticWorkflowOutput = z.infer<typeof stylisticWorkflowOutputSchema>
/** One model-emitted suggestion before normalization. */
export type PortableWorkflowSuggestion = z.infer<typeof portableStylisticSuggestionSchema>
/** One normalized suggestion. */
export type WorkflowSuggestion = z.infer<typeof stylisticSuggestionSchema>
/** Enumerates the workflow-supported genres for prompt composition helpers. */
export type PromptGenre = StylisticWorkflowInput['genero']
