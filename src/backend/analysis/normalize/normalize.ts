// Copied from stylistics-backend@8165af5 (correct-text.helpers.ts, normalization only).
import {
  portableStylisticWorkflowOutputSchema,
  stylisticWorkflowOutputSchema,
  type StylisticWorkflowOutput
} from '../schemas'
import { normalizeSuggestion } from './normalize.helpers'

/** Validates and normalizes the model's portable output before the next steps use it. */
export function normalizeWorkflowOutput(output: unknown): StylisticWorkflowOutput {
  const parsed = portableStylisticWorkflowOutputSchema.parse(output)
  return stylisticWorkflowOutputSchema.parse({
    suggestions: parsed.suggestions.map(normalizeSuggestion),
    cleanPatterns: parsed.cleanPatterns,
    conventions: parsed.conventions,
    // Left out when the model gave none, so an output without findings keeps the shape it always had.
    ...(parsed.suggestions.some((s) => s.kind) && { cases: parsed.suggestions.map((s) => s.kind ?? null) }),
    ...(parsed.passThrough && { passThrough: parsed.passThrough }),
    ...(parsed.discarded && { discarded: parsed.discarded })
  })
}
