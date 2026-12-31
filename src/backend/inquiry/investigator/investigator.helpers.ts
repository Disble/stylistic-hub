import type { LlmToolCall } from '../../ports/llm'
import type {
  InquiryActivity,
  InquiryAlternative,
  InquiryAlternatives,
  InquiryAnswer,
  InquirySource,
  InquiryThread
} from '../conversation/conversation.types'
import {
  ALTERNATIVE_DEFAULT_INTENT,
  ALTERNATIVE_TEXT_MAX_LENGTH,
  ALTERNATIVES_DEFAULT_TITLE,
  ALTERNATIVES_INSTRUCTIONS,
  ALTERNATIVES_MAX_OPTIONS,
  EXTERNAL_DENIED,
  EXTERNAL_REQUEST,
  INVESTIGATOR_INSTRUCTIONS,
  LOCAL_SOURCE,
  MANUAL_ASK,
  MANUAL_TARGET,
  NO_WEB_INSTRUCTIONS,
  SOURCE_EXCERPT_MAX_LENGTH,
  WEB_ALLOWED_INSTRUCTIONS,
  WEB_REQUEST
} from './investigator.constants'
import {
  investigatorAnswerSchema,
  investigatorAnswerWithAlternativesSchema,
  toolSourcesSchema
} from './investigator.schema'

/** Lowercase plain text without accents or quoted passages, so quoted lookup text is not a request. */
function normalizedQuestion(question: string): string {
  return question
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/«[^»]*»|“[^”]*”|"[^"]*"/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Whether the question asks for external evidence or an open-web search rather than mentioning it. */
function asksForExternalEvidence(question: string): boolean {
  const text = normalizedQuestion(question)
  if (EXTERNAL_DENIED.test(text) || LOCAL_SOURCE.test(text)) return false
  if (WEB_REQUEST.test(text)) return true
  if (!MANUAL_TARGET.test(text)) return false
  return EXTERNAL_REQUEST.test(text) || (question.includes('?') && MANUAL_ASK.test(text))
}

/** Whether the fixed consent offer must answer this question before any model or tool call. */
export function needsWebConsent(question: string, allowWeb: boolean): boolean {
  return !allowWeb && asksForExternalEvidence(question)
}

/** Whether the author explicitly refuses or prohibits external evidence in the current question. */
export function refusesExternalEvidence(question: string): boolean {
  return EXTERNAL_DENIED.test(normalizedQuestion(question))
}

/** The system instructions for this question, depending on its web permission and alternatives flag. */
export function instructionsOf(allowWeb: boolean, alternatives = false): string {
  const web = allowWeb ? WEB_ALLOWED_INSTRUCTIONS : NO_WEB_INSTRUCTIONS
  return `${INVESTIGATOR_INSTRUCTIONS}\n\n${web}${alternatives ? `\n\n${ALTERNATIVES_INSTRUCTIONS}` : ''}`
}

/** Text without citation markers, so an old turn's numbers cannot collide with this turn's. */
function withoutMarkers(text: string): string {
  return text.replace(/\[\d+\]/g, '')
}

/** The prompt JSON: the fixed context, the current proposal when it changed, the past turns without markers, and the question. */
export function promptOf(
  thread: Pick<InquiryThread, 'context' | 'turns'>,
  question: string,
  currentText?: string
): string {
  const turns = thread.turns.map((turn) => ({
    question: withoutMarkers(turn.question),
    answer: withoutMarkers(turn.answer),
    ...(turn.alternatives ? { alternatives: turn.alternatives } : {})
  }))
  return JSON.stringify(
    {
      context: thread.context,
      ...(currentText === undefined ? {} : { currentText }),
      turns,
      question
    },
    null,
    2
  )
}

/** A short plain excerpt of the text a tool returned, literal up to 280 characters and cut at a word. */
function excerptOf(text: string | undefined): string | undefined {
  if (text === undefined) return undefined
  const trimmed = text.trim()
  if (trimmed === '') return undefined
  if (trimmed.length <= SOURCE_EXCERPT_MAX_LENGTH) return trimmed
  const cut = trimmed.slice(0, SOURCE_EXCERPT_MAX_LENGTH)
  let boundary = cut.length
  for (let index = cut.length - 1; index >= 0; index -= 1) {
    if (/\s/.test(cut[index] as string)) {
      boundary = index
      break
    }
  }
  return cut.slice(0, boundary).trimEnd()
}

/** The text a tool output returned for each numbered result or entry, by number. */
function excerptsIn(output: unknown): Map<number, string> {
  const value = output as { results?: unknown; entries?: unknown } | undefined
  const items = [
    ...(Array.isArray(value?.results) ? value.results : []),
    ...(Array.isArray(value?.entries) ? value.entries : [])
  ]
  const excerpts = new Map<number, string>()
  for (const item of items) {
    const candidate = item as { number?: unknown; snippet?: unknown; text?: unknown }
    if (typeof candidate.number !== 'number' || excerpts.has(candidate.number)) continue
    const text =
      typeof candidate.snippet === 'string'
        ? candidate.snippet
        : typeof candidate.text === 'string'
          ? candidate.text
          : undefined
    if (text !== undefined) excerpts.set(candidate.number, text)
  }
  return excerpts
}

/** The sources one tool output carries, with an excerpt built from what that output returned, never an error. */
function sourcesIn(output: unknown): InquirySource[] {
  const candidate = (output as { sources?: unknown } | undefined)?.sources
  const parsed = toolSourcesSchema.safeParse(candidate)
  if (!parsed.success) return []
  const excerpts = excerptsIn(output)
  return parsed.data.map((source) => {
    const excerpt = excerptOf(excerpts.get(source.number))
    return excerpt === undefined ? source : { ...source, excerpt }
  })
}

/** Every cited candidate a turn's successful tool calls returned, numbered in order and deduplicated. */
function sourcesOf(toolCalls: readonly LlmToolCall[]): InquirySource[] {
  const byNumber = new Map<number, InquirySource>()
  for (const call of toolCalls) {
    if (call.outcome === 'ok') {
      for (const source of sourcesIn(call.output)) {
        const previous = byNumber.get(source.number)
        const excerpt = previous?.excerpt ?? source.excerpt
        byNumber.set(source.number, excerpt === undefined ? source : { ...source, excerpt })
      }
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

/** Drops every option S2 excludes and omits the field when no option remains. */
function cleanedAlternatives(
  alternatives: InquiryAlternatives | undefined,
  card: { anchor?: string | undefined; original?: string | undefined; suggestedText?: string | undefined }
): InquiryAlternatives | undefined {
  if (!alternatives) return undefined
  const shownOriginal = card.original ?? card.anchor
  const excluded = [shownOriginal, card.suggestedText]
    .filter((value): value is string => value !== undefined)
    .map((value) => value.trim())
  const options: InquiryAlternative[] = []
  const seen = new Set<string>()
  for (const option of alternatives.options) {
    if (options.length >= ALTERNATIVES_MAX_OPTIONS) break
    const text = option.text.trim()
    if (text === '' || text.length > ALTERNATIVE_TEXT_MAX_LENGTH || excluded.includes(text) || seen.has(text))
      continue
    seen.add(text)
    options.push({ intent: option.intent.trim() || ALTERNATIVE_DEFAULT_INTENT, text })
  }
  const title = alternatives.title.trim() || ALTERNATIVES_DEFAULT_TITLE
  return options.length === 0 ? undefined : { title, options }
}

/** The investigator's answer with its cited sources, activity and optional web suggestion. */
export function answerOf(
  raw: {
    answer: string
    webSuggested?: true | undefined
    alternatives?: InquiryAlternatives | undefined
  },
  toolCalls: readonly LlmToolCall[],
  allowWeb: boolean,
  card?: { anchor?: string | undefined; original?: string | undefined; suggestedText?: string | undefined }
): InquiryAnswer {
  const { answer, sources } = citedAnswer(raw.answer, sourcesOf(toolCalls))
  let alternatives: InquiryAlternatives | undefined
  if (card) {
    const validated = investigatorAnswerWithAlternativesSchema.parse({ ...raw, answer })
    alternatives = cleanedAlternatives(validated.alternatives, card)
  } else {
    investigatorAnswerSchema.parse({ ...raw, answer })
  }
  const activity = activityOf(toolCalls)
  return {
    answer,
    ...(alternatives ? { alternatives } : {}),
    ...(sources.length > 0 ? { sources } : {}),
    ...(activity.length > 0 ? { activity } : {}),
    ...(!allowWeb && raw.webSuggested === true ? { webSuggested: true as const } : {})
  }
}
