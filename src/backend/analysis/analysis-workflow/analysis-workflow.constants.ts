import { PIPELINE_STEP } from '../../pipeline/pipeline-catalog'
import type { AnalysisPass, AnalysisProgress } from '../analysis'

/** The workflow that runs one analysis: its parts in parallel, then one profile update. */
export const ANALYSIS_WORKFLOW = 'analysis'
/** The child workflow that corrects one part of one chunk. */
export const PART_WORKFLOW = 'analyze-part'
/** The child workflow that updates the document's profile from a whole analysis. */
export const PROFILE_WORKFLOW = 'update-profile'

/** Where a part is while its Quick checks run: they use no model, so they only check. */
export const STATIC_CHECK_PROGRESS: AnalysisProgress = { pass: 'static-check', section: 'checking' }

/** The pipeline step each correction pass of a part runs under. */
export const PASS_STEP: Record<AnalysisPass, string> = {
  instructions: PIPELINE_STEP.instructions,
  correction: PIPELINE_STEP.correction
}
