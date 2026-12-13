import { describe, expect, it } from 'vitest'
import type { PipelineStep, PipelineView } from '../../../shared/bridge'
import { modelSteps, modelsInUse, splitModel } from './pipeline-models'

/** A step with only what these helpers read. */
function step(id: string, order: number, effective: string | null | undefined): PipelineStep {
  return {
    id,
    group: 'analysis',
    order,
    fixed: false,
    usesModel: effective !== undefined,
    title: id,
    summary: '',
    description: '',
    available: true,
    ...(effective === undefined ? {} : { model: { chosen: null, effective, fallback: false } }),
    options: []
  }
}

/** A pipeline of the given steps. */
const view = (...steps: PipelineStep[]): PipelineView => ({ schemaVersion: 1, steps, fastMode: false })

describe('modelSteps', () => {
  it('keeps the steps that run a model, in pipeline order', () => {
    const steps = modelSteps(view(step('b', 30, 'x/1'), step('fixed', 10, undefined), step('a', 20, 'x/1')))

    expect(steps.map((s) => s.id)).toEqual(['a', 'b'])
  })
})

describe('modelsInUse', () => {
  it('lists each model the AI steps run with once, in step order', () => {
    const pipeline = view(
      step('a', 10, 'openai/gpt'),
      step('b', 20, 'anthropic/claude'),
      step('c', 30, 'openai/gpt')
    )

    expect(modelsInUse(pipeline)).toEqual(['openai/gpt', 'anthropic/claude'])
  })

  it('counts no model for a step that has none', () => {
    expect(modelsInUse(view(step('a', 10, null)))).toEqual([])
  })
})

describe('splitModel', () => {
  it('splits at the first slash, since model ids may hold slashes', () => {
    expect(splitModel('openrouter/meta/llama-4')).toEqual({ provider: 'openrouter', id: 'meta/llama-4' })
  })
})
