import type { SuggestionRecord } from '../../ports/recorder'
import type { StylisticWorkflowOutput, WorkflowSuggestion } from '../schemas'
import type { PartInput } from './analysis-workflow.types'

/**
 * The record of the suggestions a part saved: each under the id the hub database gave it, with the case the
 * model declared for it and whether the model wrote it. `saved` holds the very objects of `output.suggestions`
 * that were kept, so one that is not among them came from a static finding.
 */
export function suggestionRecords(
  { analysisId, chunkId, part }: PartInput,
  output: StylisticWorkflowOutput,
  saved: WorkflowSuggestion[],
  ids: string[]
): SuggestionRecord[] {
  return ids.map((id, position) => {
    const suggestion = saved[position] as WorkflowSuggestion
    const written = output.suggestions.indexOf(suggestion)
    return {
      id,
      analysisId,
      chunkId,
      part,
      position,
      category: suggestion.category,
      severity: suggestion.severity,
      case: output.cases?.[written] ?? null,
      origin: written === -1 ? 'static' : 'model',
      body: JSON.stringify(suggestion)
    }
  })
}
