import type { StylisticWorkflowOutput } from '../schemas'

/** Input used to generate the next persisted document style profile. */
export type UpdateDocumentStyleProfileInput = {
  documentKey: string
  currentProfileMarkdown: string
  correctionPatternsWordCount: number
  suggestions: StylisticWorkflowOutput['suggestions']
  cleanPatterns: string[]
  conventions: string[]
}
