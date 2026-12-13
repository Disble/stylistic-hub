import type { ProviderSummary } from '../../../../shared/bridge'
import { splitModel } from '../../../pipeline'
import { isLocalModel, providerName } from '../../model-names'

/** Whose model it is: the subscription it comes from, or this computer, and whether every AI step shares it. */
export function ownerLine(model: string, providers: ProviderSummary[], shared: boolean): string {
  const owner = isLocalModel(model)
    ? 'Runs on this computer'
    : `Your ${providerName(providers, splitModel(model).provider)} subscription`
  return shared ? `${owner} · same as every AI step` : owner
}

/** Said when the step's own choice is not available and it runs with the model of every step. */
export function fallbackLine(effectiveName: string): string {
  return `The model you chose for this step is not available, so it uses ${effectiveName}.`
}
