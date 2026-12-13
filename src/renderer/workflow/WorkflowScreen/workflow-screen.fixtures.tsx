import { render, screen } from '@testing-library/react'
import { vi } from 'vitest'
import type { HubBridge, ModelSummary, PipelineStep, PipelineView } from '../../../shared/bridge'
import { fakeHub } from '../../fake-hub'
import { WorkflowScreen } from './WorkflowScreen'

/** A step with the given overrides; the model of an AI step follows the global model by default. */
export function step(
  id: string,
  group: string,
  order: number,
  extra: Partial<PipelineStep> = {}
): PipelineStep {
  return {
    id,
    group,
    order,
    fixed: false,
    usesModel: false,
    title: `Title of ${id}`,
    summary: `Summary of ${id}`,
    description: `Description of ${id}`,
    available: true,
    options: [],
    ...extra
  }
}

/** An AI step: it has the model option and its model. */
export function aiStep(
  id: string,
  group: string,
  order: number,
  extra: Partial<PipelineStep> = {}
): PipelineStep {
  return step(id, group, order, {
    usesModel: true,
    modelHint: `Hint of ${id}`,
    model: { chosen: null, effective: 'openai/gpt-5', fallback: false },
    options: [{ id: 'model', kind: 'model', label: 'Model', value: null }],
    ...extra
  })
}

/** A pipeline as the server describes it, deliberately out of order. */
export function pipeline(...overrides: PipelineStep[]): PipelineView {
  const steps = [
    step('output', 'output', 50, { fixed: true }),
    aiStep('review', 'analysis', 40),
    step('input', 'input', 10, { fixed: true }),
    aiStep('prefs', 'analysis', 30, {
      options: [
        {
          id: 'instructions',
          kind: 'text',
          label: 'Instructions, one per line',
          maxLength: 500,
          value: 'Be brief\n\nNo adverbs'
        },
        { id: 'model', kind: 'model', label: 'Model', value: null }
      ]
    }),
    aiStep('feedback', 'learning', 60),
    aiStep('chat', 'on-request', 80),
    step('future', 'long-term-memory', 90, { fixed: true })
  ]
  const replaced = new Set(overrides.map((o) => o.id))
  return {
    schemaVersion: 1,
    steps: [...steps.filter((s) => !replaced.has(s.id)), ...overrides],
    fastMode: false
  }
}

/** Shows the screen on a fake hub whose server answers `view`. */
export function show(
  view: PipelineView | undefined,
  hub: Partial<HubBridge['pipeline']> = {},
  onOpenProvider = vi.fn(),
  provider: Partial<HubBridge['provider']> = {}
) {
  /** The models Pi offers: two of subscriptions and one of the local server. */
  const models: ModelSummary[] = [
    { provider: 'openai', id: 'gpt-5', name: 'GPT-5' },
    { provider: 'anthropic', id: 'claude', name: 'Claude Sonnet' },
    { provider: 'local', id: 'llama', name: 'Llama Local' }
  ]
  window.hub = fakeHub({
    pipeline: { get: async () => view, ...hub },
    provider: {
      list: async () => [
        { id: 'openai', name: 'OpenAI', configured: true, authMethods: [] },
        { id: 'anthropic', name: 'Anthropic', configured: true, authMethods: [] }
      ],
      listModels: async () => models,
      getFastMode: async () => ({ enabled: false, supported: true, model: 'openai/gpt-5' }),
      ...provider
    }
  })
  render(<WorkflowScreen onOpenProvider={onOpenProvider} />)
  return onOpenProvider
}

/** The card button of a step. */
export function card(id: string) {
  return screen.getByRole('button', { name: new RegExp(`Title of ${id}`) })
}
