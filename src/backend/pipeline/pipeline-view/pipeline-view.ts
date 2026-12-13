import { PIPELINE_STEPS } from '../pipeline-catalog'
import type { StepDescriptor } from '../pipeline-catalog'
import { stepView } from './pipeline-view.helpers'
import type { PipelineView, PipelineViewInput } from './pipeline-view.types'

/**
 * The pipeline as the hub draws it: the catalog's steps in canvas order, each with the values its
 * options hold now, the model it runs with and whether it can run. Pure: the stored values, the
 * instructions, fast mode and the model resolver come in; data goes out.
 */
export function buildPipelineView(
  input: PipelineViewInput,
  catalog: StepDescriptor[] = PIPELINE_STEPS
): PipelineView {
  const steps = [...catalog].sort((a, b) => a.order - b.order).map((step) => stepView(step, input))
  return { schemaVersion: 1, steps, fastMode: input.fastMode }
}
