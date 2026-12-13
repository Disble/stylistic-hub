import type { ModelSummary, PipelineStep, ProviderSummary } from '../../../shared/bridge'
import { splitModel } from '../../pipeline'
import type { BreakdownRow } from './model-breakdown.types'

/** One row per AI step: its title, the model it runs with now and the provider that model comes from. */
export function breakdownRows(
  steps: PipelineStep[],
  models: ModelSummary[],
  providers: ProviderSummary[]
): BreakdownRow[] {
  return steps.map((step) => {
    const running = step.model?.effective
    if (!running) return { id: step.id, step: step.title, model: 'No model', provider: '' }
    const { provider, id } = splitModel(running)
    return {
      id: step.id,
      step: step.title,
      model: models.find((m) => m.provider === provider && m.id === id)?.name ?? id,
      provider: providers.find((p) => p.id === provider)?.name ?? provider
    }
  })
}

/** Titles joined as prose: "A", "A and B", "A, B and C". */
export function joinTitles(titles: string[]): string {
  if (titles.length < 2) return titles.join('')
  return `${titles.slice(0, -1).join(', ')} and ${titles[titles.length - 1]}`
}
