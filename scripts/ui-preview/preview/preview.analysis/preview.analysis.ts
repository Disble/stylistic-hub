import { previewAnalysis } from './preview.analysis.helpers'

/** The analysis detail of the Metrics screen over an invented record: the same analysis for any id. */
export function analysisPreview() {
  return { analysis: async () => previewAnalysis() }
}
