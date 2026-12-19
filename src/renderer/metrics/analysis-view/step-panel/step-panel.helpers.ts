import { formatCost, formatDuration, formatStepTokens } from '../../format'
import { DECISIONS, readBody } from '../../explore-view/explore-lists'
import { rowName } from '../../metrics-breakdown'
import type { ObservabilityDetailSuggestion, ObservabilitySpan } from '../../../../shared/bridge'
import type { Step } from '../analysis-view.types'
import { FAST_TIER_FALLBACK, FAST_TIER_NOTE } from './step-panel.constants'
import type { Field, SuggestionCard, TextBlock } from './step-panel.types'

/** What the requests of a step did at the fast tier: it failed and the last was sent without it, or the last used it or did not. */
function fastTierOf(step: Step): string | null {
  const last = step.span
  const failed = step.spans.slice(0, -1).some((span) => span.fastTier === true && span.stopReason === 'error')
  if (failed && last.fastTier === false) return FAST_TIER_FALLBACK
  if (last.fastTier === null) return null
  return last.fastTier ? 'used' : 'not used'
}

/** What to warn about in a step: a request that failed at the fast tier and was sent again, or else the last request's error. */
export function noteOf(step: Step): string | undefined {
  return fastTierOf(step) === FAST_TIER_FALLBACK ? FAST_TIER_NOTE : (step.span.error ?? undefined)
}

/** The lines of the Details tab: when and how long, and for a model call everything the record kept of its requests. */
export function fieldsOf(step: Step): Field[] {
  const { span, spans } = step
  const fields: Field[] = [
    ['Started at', formatDuration(step.offsetMs)],
    ['Duration', formatDuration(step.durationMs)]
  ]
  if (span.kind === 'local') {
    const result = resultOf(step)
    return result === undefined ? fields : [...fields, ['Result', result]]
  }
  const total = (label: string, pick: (entry: ObservabilitySpan) => number | null): Field[] => {
    const known = spans.map(pick).filter((value) => value !== null)
    return known.length === 0 ? [] : [[label, formatStepTokens(known.reduce((sum, value) => sum + value, 0))]]
  }
  const known = (label: string, value: string | null): Field[] => (value === null ? [] : [[label, value]])
  const firstToken =
    span.firstTokenAt === null ? null : Date.parse(span.firstTokenAt) - Date.parse(span.startedAt)
  const took = Date.parse(span.endedAt) - Date.parse(span.startedAt)
  const speed = span.outputTokens !== null && took > 0 ? (span.outputTokens * 1000) / took : null
  return [
    ...fields,
    ...known('Model', span.model),
    ...known(
      'Prompt version',
      span.promptVersion && rowName('promptVersion', span.promptVersion, null, span.step)
    ),
    ['Provider requests', String(spans.length)],
    ...known('Fast tier', fastTierOf(step)),
    ...total('Input tokens', (entry) => entry.inputTokens),
    ...total('Cache read tokens', (entry) => entry.cacheReadTokens),
    ...total('Output tokens', (entry) => entry.outputTokens),
    ...total('of which reasoning', (entry) => entry.reasoningTokens),
    ...total('Cache write tokens', (entry) => entry.cacheWriteTokens),
    ...known('Cost', step.cost === null ? null : formatCost(step.cost)),
    ...known('Stop reason', span.stopReason),
    ...known('First token after', firstToken === null ? null : `${(firstToken / 1000).toFixed(1)} s`),
    ...known('Speed', speed === null ? null : `${Math.round(speed)} tokens per second`),
    ...known('Response id', span.responseId),
    ['Suggestions', String(step.suggestions.length)]
  ]
}

/** What a recorded text holds as JSON, or undefined when it is not JSON. */
function parsed(text: string | null): unknown {
  if (text === null) return undefined
  try {
    return JSON.parse(text) as unknown
  } catch {
    return undefined
  }
}

/**
 * The texts the step's last request received (its system prompt, the findings of the static check before it, and its
 * input) or returned (its answer, or for a step on this computer its output); what it did not record is left out.
 * A static check's input is the request it was given, `{ text }`: its text is the text of the part.
 */
export function blocksOf(step: Step, which: 'input' | 'output', steps: Step[]): TextBlock[] {
  const { span } = step
  const size = (count: number | null) => (count === null ? '' : `${formatStepTokens(count)} tokens`)
  const block = (title: string, text: string | null, label = ''): TextBlock[] =>
    text === null ? [] : [{ title, size: label, text }]
  if (which === 'output')
    return block(span.kind === 'model' ? 'Answer' : 'Output', span.output, size(span.outputTokens))
  if (span.kind === 'local') {
    if (span.step !== 'static-check') return block('Input', span.input)
    const request = parsed(span.input) as { text?: unknown } | undefined
    return block('Text of the part', typeof request?.text === 'string' ? request.text : span.input)
  }
  // What the static check of the same part found goes into the prompt, after the system prompt.
  const findings = steps.find(
    (entry) =>
      entry.span.kind === 'local' &&
      entry.span.step === 'static-check' &&
      entry.span.chunkId === span.chunkId &&
      entry.span.part === span.part &&
      entry.span.output !== null
  )?.span.output
  const cached = span.cacheReadTokens
  const read = cached ? `${formatStepTokens(cached)} tokens, read from cache` : ''
  return [
    ...block('System prompt', span.system, read),
    ...block(
      'Static check findings',
      findings === undefined || findings === null
        ? null
        : JSON.stringify(parsed(findings) ?? findings, null, 2),
      'from the step before'
    ),
    ...block('Text of the part', span.input, size(span.inputTokens))
  ]
}

/** What a step on this computer came to, in a line, when its recorded output says: findings counted, suggestions stored, a profile read. */
export function resultOf(step: Step): string | undefined {
  const { span } = step
  const output = parsed(span.output)
  const counted = (list: unknown, one: string, many: string) =>
    Array.isArray(list) ? `${list.length} ${list.length === 1 ? one : many}` : undefined
  if (span.kind !== 'local') return undefined
  if (span.step === 'static-check') {
    const found = counted(output, 'finding', 'findings')
    return found && `${found} passed to the corrector`
  }
  if (span.step === 'save') {
    const stored = counted(
      (output as { suggestions?: unknown } | undefined)?.suggestions,
      'suggestion',
      'suggestions'
    )
    return stored && `${stored} stored`
  }
  return span.step === 'load-profile' && typeof output === 'string' && output ? 'Profile read' : undefined
}

/** A suggestion as its card shows it: its case, what the author decided, and what it changes and why. */
export function cardOf(suggestion: ObservabilityDetailSuggestion): SuggestionCard {
  const { from, to, why } = readBody(suggestion.body)
  const replaces = from !== undefined && to !== undefined
  return {
    id: suggestion.id,
    kind: rowName('case', suggestion.case),
    state: DECISIONS[suggestion.decision ?? 'none'],
    from: replaces ? from : undefined,
    to: replaces ? to : undefined,
    why
  }
}
