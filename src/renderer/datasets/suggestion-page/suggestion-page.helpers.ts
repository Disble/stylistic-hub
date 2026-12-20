import { blocksOf, type Step } from '../../metrics/analysis-view'
import { rowName } from '../../metrics/metrics-breakdown'
import { formatCost, formatStepTokens } from '../../metrics/format'
import type { Paragraph, PartSuggestion, RecordedPart } from '../recorded-parts'
import { PART_STEPS, producedBy } from '../recorded-parts'
import { BLOCK_TITLES } from './suggestion-page.constants'

/** The step of the analysis that made the suggestion, among the steps of its part. */
export function stepOf(steps: Step[], part: RecordedPart, suggestion: PartSuggestion): Step | undefined {
  const key = producedBy(part, suggestion)
  return steps.find(
    (step) => step.span.step === key && step.span.chunkId === part.chunkId && step.span.part === part.part
  )
}

/** The sentence around the suggestion with the suggestion marked in it; the suggestion alone when the context lacks it. */
export function contextOf(suggestion: PartSuggestion): Paragraph {
  const inside = suggestion.context.indexOf(suggestion.anchor)
  const mark = { kind: 'suggestion', suggestion } as const
  if (!suggestion.anchor || inside < 0) return [mark]
  const before = suggestion.context.slice(0, inside)
  const after = suggestion.context.slice(inside + suggestion.anchor.length)
  return [
    ...(before ? [{ kind: 'text' as const, text: before }] : []),
    mark,
    ...(after ? [{ kind: 'text' as const, text: after }] : [])
  ]
}

/** `Produced by step 4, Correction` and the line under it listing every step of a part. */
export function producedHeading(key: string): { title: string; subtitle: string } {
  const position = PART_STEPS.findIndex((step) => step.key === key)
  return {
    title: `Produced by step ${position + 1}, ${PART_STEPS[position]?.label ?? key}`,
    subtitle: `Of ${PART_STEPS.length} steps: ${PART_STEPS.map((step) => step.label).join(', ')}`
  }
}

/** The tokens of a model step as the mockup says them: `9.8K in · 2.1K out`; the cache counts as input. */
export function tokensLine(step: Step): string {
  const sum = (pick: (span: Step['span']) => number | null) =>
    step.spans.reduce((total, span) => total + (pick(span) ?? 0), 0)
  const input = sum(
    (span) => (span.inputTokens ?? 0) + (span.cacheReadTokens ?? 0) + (span.cacheWriteTokens ?? 0)
  )
  return `${formatStepTokens(input)} in · ${formatStepTokens(sum((span) => span.outputTokens))} out`
}

/** The cost of a step, when the record has it. */
export function costLine(step: Step): string | undefined {
  return step.cost === null ? undefined : formatCost(step.cost)
}

/**
 * The texts a step received (`input`) or answered, as Metrics reads them from the record, with the names of this
 * screen: the system prompt carries its prompt version, and the static check is the quick checks.
 */
export function blocksFor(step: Step, steps: Step[], which: 'input' | 'output') {
  return blocksOf(step, which, steps).map((block) => ({
    ...block,
    title:
      block.title === 'System prompt' && step.span.promptVersion
        ? `Prompt · ${rowName('promptVersion', step.span.promptVersion, null, step.span.step)}`
        : (BLOCK_TITLES[block.title] ?? block.title)
  }))
}
