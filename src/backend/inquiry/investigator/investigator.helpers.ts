import type { LlmToolCall } from '../../ports/llm'
import type {
  InquiryActivity,
  InquiryAnswer,
  InquirySource,
  InquiryThread
} from '../conversation/conversation.types'
import { toolSourcesSchema } from './investigator.schema'

/** Text without citation markers, so an old turn's numbers cannot collide with this turn's. */
function withoutMarkers(text: string): string {
  return text.replace(/\[\d+\]/g, '')
}

/** The prompt JSON: the fixed context, the past turns without markers or optional data, and the question. */
export function promptOf(thread: Pick<InquiryThread, 'context' | 'turns'>, question: string): string {
  const turns = thread.turns.map((turn) => ({
    question: withoutMarkers(turn.question),
    answer: withoutMarkers(turn.answer)
  }))
  return JSON.stringify({ context: thread.context, turns, question }, null, 2)
}

/** The sources one tool output carries, or none when it is not a source result. */
function sourcesIn(output: unknown): InquirySource[] {
  const candidate = (output as { sources?: unknown } | undefined)?.sources
  const parsed = toolSourcesSchema.safeParse(candidate)
  return parsed.success ? parsed.data : []
}

/** Every cited candidate a turn's successful tool calls returned, numbered in order and deduplicated. */
function sourcesOf(toolCalls: readonly LlmToolCall[]): InquirySource[] {
  const byNumber = new Map<number, InquirySource>()
  for (const call of toolCalls) {
    if (call.outcome === 'ok') {
      for (const source of sourcesIn(call.output)) byNumber.set(source.number, source)
    }
  }
  return [...byNumber.values()].sort((first, second) => first.number - second.number)
}

/** The query of one tool call, empty when the model sent no usable input. */
function queryOf(input: unknown): string {
  const query = (input as { query?: unknown } | undefined)?.query
  return typeof query === 'string' ? query : ''
}

/** The activity of the turn, one entry per tool call in order. */
function activityOf(toolCalls: readonly LlmToolCall[]): InquiryActivity[] {
  return toolCalls.map((call) => ({
    tool: call.name,
    query: queryOf(call.input),
    outcome: call.outcome,
    durationMs: call.durationMs
  }))
}

/** The answer with only the cited markers kept, and the sources those markers name. */
function citedAnswer(answer: string, available: readonly InquirySource[]) {
  const byNumber = new Map(available.map((source) => [source.number, source]))
  const cited = new Set<number>()
  const text = answer.replace(/\[(\d+)\]/g, (marker, digits: string) => {
    const number = Number(digits)
    if (!byNumber.has(number)) return ''
    cited.add(number)
    return marker
  })
  return {
    answer: text.trim(),
    sources: available.filter((source) => cited.has(source.number))
  }
}

/** The investigator's answer with its cited sources and activity, omitting both when empty. */
export function answerOf(raw: string, toolCalls: readonly LlmToolCall[]): InquiryAnswer {
  const { answer, sources } = citedAnswer(raw, sourcesOf(toolCalls))
  const activity = activityOf(toolCalls)
  return {
    answer,
    ...(sources.length > 0 ? { sources } : {}),
    ...(activity.length > 0 ? { activity } : {})
  }
}
