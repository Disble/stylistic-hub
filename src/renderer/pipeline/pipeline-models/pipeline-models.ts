import type { PipelineOption, PipelineStep, PipelineView } from '../../../shared/bridge'

/** The steps that run a model, in the order the pipeline runs them. */
export function modelSteps(view: PipelineView): PipelineStep[] {
  return view.steps.filter((step) => step.usesModel).sort((a, b) => a.order - b.order)
}

/** Each model the AI steps run with now, once, in step order; a step with no model at all adds none. */
export function modelsInUse(view: PipelineView): string[] {
  const models = modelSteps(view).map((step) => step.model?.effective)
  return [...new Set(models.filter((model): model is string => typeof model === 'string'))]
}

/** The fast-mode switch and the step the server keeps it on, or none on a server without it. */
export function fastModeOption(
  view: PipelineView
): { step: string; option: Extract<PipelineOption, { kind: 'fastMode' }> } | undefined {
  for (const step of view.steps)
    for (const option of step.options) if (option.kind === 'fastMode') return { step: step.id, option }
  return undefined
}

/** The provider and id of a `provider/id`; provider ids never hold a slash, model ids may. */
export function splitModel(model: string): { provider: string; id: string } {
  const slash = model.indexOf('/')
  return { provider: model.slice(0, slash), id: model.slice(slash + 1) }
}
