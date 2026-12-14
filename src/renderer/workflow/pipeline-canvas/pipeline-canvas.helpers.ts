import type { PipelineStep } from '../../../shared/bridge'
import { ROW_GROUPS } from './pipeline-canvas.constants'
import type { CanvasLayout } from './pipeline-canvas.types'

/** Sorts the steps by `order` and places each by its group; a group the hub does not know gets a section of its own. */
export function layoutSteps(steps: PipelineStep[]): CanvasLayout {
  const sorted = [...steps].sort((a, b) => a.order - b.order)
  const inGroup = (group: string) => sorted.filter((step) => step.group === group)
  const known = new Set<string>([...ROW_GROUPS, 'learning', 'on-request'])
  const otherGroups = [...new Set(sorted.map((step) => step.group).filter((group) => !known.has(group)))]
  return {
    row: ROW_GROUPS.map((group) => ({ group, steps: inGroup(group) })).filter(({ steps: s }) => s.length > 0),
    learning: inGroup('learning'),
    onRequest: inGroup('on-request'),
    others: otherGroups.map((group) => ({ group, steps: inGroup(group) }))
  }
}

/** A group id in capital words for its label: `long-term_memory` becomes `LONG TERM MEMORY`. */
export function groupLabel(id: string): string {
  return id.replace(/[-_]+/g, ' ').trim().toUpperCase()
}
