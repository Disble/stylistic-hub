import type { LlmToolCall } from '../../ports/llm'
import type {
  InquiryActivity,
  InquiryAnswer,
  InquirySource,
  InquiryThread
} from '../conversation/conversation.types'
import {
  INVESTIGATOR_INSTRUCTIONS,
  NO_WEB_INSTRUCTIONS,
  WEB_ALLOWED_INSTRUCTIONS
} from './investigator.constants'
import { investigatorAnswerSchema, toolSourcesSchema } from './investigator.schema'

/** The system instructions for this question, depending on whether its author allowed the web. */
export function instructionsOf(allowWeb: boolean): string {
  return `${INVESTIGATOR_INSTRUCTIONS}\n\n${allowWeb ? WEB_ALLOWED_INSTRUCTIONS : NO_WEB_INSTRUCTIONS}`
}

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

/** Whether a character is an ASCII digit. */
function isDigit(char: string | undefined): boolean {
  return char !== undefined && char >= '0' && char <= '9'
}

/** Removes any leftover `[digits]` marker in one linear pass, including nested artifacts. */
function withoutLeftoverMarkers(text: string): string {
  const kept: string[] = []
  for (const char of text) {
    kept.push(char)
    if (char !== ']') continue
    let start = kept.length - 2
    while (isDigit(kept[start])) start -= 1
    if (kept[start] === '[' && start < kept.length - 2) kept.length = start
  }
  return kept.join('')
}

/** The answer with cited markers renumbered from 1 by first appearance, and those sources in order. */
function citedAnswer(answer: string, available: readonly InquirySource[]) {
  const byNumber = new Map(available.map((source) => [source.number, source]))
  const newNumbers = new Map<number, number>()
  const cited: InquirySource[] = []
  const marked = answer.replace(/\[(\d+)\]/g, (_marker, digits: string) => {
    const number = Number(digits)
    const source = byNumber.get(number)
    if (!source) return ''
    const existing = newNumbers.get(number)
    if (existing !== undefined) return `\uE000${existing}\uE001`
    const next = cited.length + 1
    newNumbers.set(number, next)
    cited.push({ ...source, number: next })
    return `\uE000${next}\uE001`
  })
  const text = withoutLeftoverMarkers(marked)
    .trim()
    .replace(/\uE000(\d+)\uE001/g, '[$1]')
  return { answer: text, sources: cited }
}

/** The investigator's answer with its cited sources, activity and optional web suggestion. */
export function answerOf(
  raw: { answer: string; webSuggested?: true | undefined },
  toolCalls: readonly LlmToolCall[],
  allowWeb: boolean
): InquiryAnswer {
  const { answer, sources } = citedAnswer(raw.answer, sourcesOf(toolCalls))
  investigatorAnswerSchema.parse({ ...raw, answer })
  const activity = activityOf(toolCalls)
  return {
    answer,
    ...(sources.length > 0 ? { sources } : {}),
    ...(activity.length > 0 ? { activity } : {}),
    ...(!allowWeb && raw.webSuggested === true ? { webSuggested: true as const } : {})
  }
}
