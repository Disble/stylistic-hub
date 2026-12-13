import type { ModelSummary, ProviderSummary } from '../../../shared/bridge'
import type { ModelGroup, ModelRef } from './model-combobox.types'

/** Option value of a model: provider ids never contain a slash, model ids may. */
export function modelKey(model: ModelRef): string {
  return `${model.provider}/${model.id}`
}

/** The listed model the reference names, if any. */
export function findModel(models: ModelSummary[], ref: ModelRef | undefined): ModelSummary | undefined {
  if (!ref) return undefined
  return models.find((m) => modelKey(m) === modelKey(ref))
}

/** The provider and id inside an option value. */
export function parseKey(key: string): ModelRef {
  const slash = key.indexOf('/')
  return { provider: key.slice(0, slash), id: key.slice(slash + 1) }
}

/** The name of a provider, or its id when it is not listed. */
function providerName(providers: ProviderSummary[], id: string): string {
  return providers.find((p) => p.id === id)?.name ?? id
}

/** True when the text appears in the model name or in its provider's name, ignoring case. */
function matches(text: string, model: ModelSummary, providers: ProviderSummary[]): boolean {
  const needle = text.trim().toLowerCase()
  return (
    model.name.toLowerCase().includes(needle) ||
    providerName(providers, model.provider).toLowerCase().includes(needle)
  )
}

/**
 * Groups the models that match the text by provider, in the order the providers first appear.
 * A small pure helper instead of `useComboboxFilter`, which filters a flat list of options.
 */
export function groupModels(
  models: ModelSummary[],
  providers: ProviderSummary[],
  text: string
): ModelGroup[] {
  const kept = models.filter((m) => matches(text, m, providers))
  return [...new Set(kept.map((m) => m.provider))].map((provider) => ({
    key: provider,
    label: providerName(providers, provider),
    models: kept.filter((m) => m.provider === provider)
  }))
}

/** The suggested models the list offers and that match the text, in the order suggested. */
export function suggestedModels(
  models: ModelSummary[],
  providers: ProviderSummary[],
  suggested: ModelRef[],
  text: string
): ModelSummary[] {
  return suggested
    .map((s) => models.find((m) => m.provider === s.provider && m.id === s.id))
    .filter((m): m is ModelSummary => m !== undefined && matches(text, m, providers))
}
