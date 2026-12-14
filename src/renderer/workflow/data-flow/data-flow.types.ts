import type { PipelineStep, ProviderSummary } from '../../../shared/bridge'

/** The step whose data flow is told, and the providers that name where its text goes. */
export interface DataFlowProps {
  step: PipelineStep
  providers: ProviderSummary[]
}
