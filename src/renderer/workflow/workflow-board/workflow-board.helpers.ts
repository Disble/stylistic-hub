import type { PipelineStep } from '../../../shared/bridge'

/** The step the board opens on: the first one, in pipeline order, that has something to adjust, else the first. */
export function defaultStep(steps: PipelineStep[]): PipelineStep | undefined {
  const ordered = [...steps].sort((a, b) => a.order - b.order)
  return ordered.find((step) => step.options.length > 0) ?? ordered[0]
}
