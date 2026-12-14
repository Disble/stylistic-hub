import type { PipelineStep, RunningAnalysis } from '../../../shared/bridge'
import { UNFINISHED } from './live-state.constants'
import type { LiveBadge, LiveSection, LiveState } from './live-state.types'

/** The section being worked on: the chunks no longer queued or running, plus one, never past the last. */
export function sectionOf(chunks: RunningAnalysis['chunks']): LiveSection {
  const n = chunks.length
  const finished = chunks.filter((chunk) => !UNFINISHED.has(chunk.status)).length
  return { k: Math.min(finished + 1, n), n }
}

/**
 * The live state of a pipeline: the working step is the analysis step whose id is the analysis's `progress.pass`,
 * or the first analysis step while there is no progress. Badges come from groups and order, never from names.
 */
export function liveState(steps: PipelineStep[], analysis: RunningAnalysis): LiveState {
  const sorted = [...steps].sort((a, b) => a.order - b.order)
  const analysisSteps = sorted.filter((step) => step.group === 'analysis')
  const { progress } = analysis
  const working = progress ? analysisSteps.find((step) => step.id === progress.pass) : analysisSteps[0]
  const badges: Record<string, LiveBadge> = {}
  for (const step of sorted) {
    const badge = badgeOf(step, working)
    if (badge) badges[step.id] = badge
  }
  return {
    title: analysis.documentTitle,
    section: sectionOf(analysis.chunks),
    workingId: working?.id,
    badges
  }
}

/** One step's badge: done before the working step, working, next for output, later for learning, none on request. */
function badgeOf(step: PipelineStep, working: PipelineStep | undefined): LiveBadge | undefined {
  if (step.group === 'input') return 'Done'
  if (step.group === 'output') return 'Next'
  if (step.group === 'learning') return 'Later'
  if (step.group !== 'analysis' || !working) return undefined
  if (step === working) return 'Working'
  return step.order < working.order ? 'Done' : undefined
}
