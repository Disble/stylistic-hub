import { PIPELINE_STEP } from '../../pipeline/pipeline-catalog'
import type { AnalysisPass } from '../analysis'

/** The workflow that runs one analysis: its parts in parallel, then one profile update. */
export const ANALYSIS_WORKFLOW = 'analysis'
/** The child workflow that corrects one part of one chunk. */
export const PART_WORKFLOW = 'analyze-part'
/** The child workflow that updates the document's profile from a whole analysis. */
export const PROFILE_WORKFLOW = 'update-profile'

/** The pipeline step each correction pass of a part runs under. */
export const PASS_STEP: Record<AnalysisPass, string> = {
  instructions: PIPELINE_STEP.instructions,
  correction: PIPELINE_STEP.correction
}
