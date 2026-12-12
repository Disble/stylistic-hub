import type { z } from 'zod'
import type { feedbackWorkflowInputSchema } from './schemas.schema'

/** Prompt input accepted by the document-backed feedback prompt builder. */
export type ProcessFeedbackPromptInput = z.infer<typeof feedbackWorkflowInputSchema> & {
  authorProfile: string
}
