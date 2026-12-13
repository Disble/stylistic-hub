import type { PipelineStep, ProviderSummary } from '../../../shared/bridge'
import { splitModel } from '../../pipeline'
import { isLocalModel, providerName } from '../model-names'
import { GOES_TO_PROVIDER, LOCAL_MODEL_STAYS_HERE, STAYS_HERE } from './data-flow.constants'

/** Where the text of this step goes, in one sentence for people who are not experts. */
export function dataFlowLine(step: PipelineStep, providers: ProviderSummary[]): string {
  if (!step.usesModel) return STAYS_HERE
  const model = step.model?.effective
  if (!model) return GOES_TO_PROVIDER
  if (isLocalModel(model)) return LOCAL_MODEL_STAYS_HERE
  return `Your text is sent to ${providerName(providers, splitModel(model).provider)}.`
}
