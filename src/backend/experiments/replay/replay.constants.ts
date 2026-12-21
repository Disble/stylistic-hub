import type { ZodType } from 'zod'
import { updateDocumentStyleProfileResultSchema } from '../../analysis/schemas'
import { processFeedbackResultSchema } from '../../feedback/schemas'
import { PIPELINE_STEP } from '../../pipeline/pipeline-catalog'
import type { Step } from '../../ports/workflow-engine'

/** Steps run at once, with no store: a replay is never retried and never resumed. */
export const INLINE: Step = {
  run: (_name, fn) => fn(),
  child: () => Promise.reject(new Error('A replayed part starts no workflow.'))
}

/** The catalogued steps outside the correction passes whose recorded request a test may send again. */
export const SPAN_STEPS = [
  PIPELINE_STEP.profileUpdate,
  PIPELINE_STEP.feedback,
  PIPELINE_STEP.profileChat
] as const

/** One of the catalogued steps a test may send again. */
export type SpanStep = (typeof SPAN_STEPS)[number]

/** The answer schema each step a test may send again asks the model for today, as the step itself asks it. */
export const SPAN_SCHEMAS: Record<SpanStep, ZodType> = {
  [PIPELINE_STEP.profileUpdate]: updateDocumentStyleProfileResultSchema,
  [PIPELINE_STEP.feedback]: processFeedbackResultSchema,
  [PIPELINE_STEP.profileChat]: updateDocumentStyleProfileResultSchema
}
