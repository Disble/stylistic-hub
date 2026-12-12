/** The workflow that runs one analysis: its parts in parallel, then one profile update. */
export const ANALYSIS_WORKFLOW = 'analysis'
/** The child workflow that corrects one part of one chunk. */
export const PART_WORKFLOW = 'analyze-part'
/** The child workflow that updates the document's profile from a whole analysis. */
export const PROFILE_WORKFLOW = 'update-profile'
