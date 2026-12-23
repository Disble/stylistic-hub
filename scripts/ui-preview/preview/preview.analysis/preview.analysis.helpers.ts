import type { ObservabilityAnalysisDetail, ObservabilitySpan } from '../../../../src/shared/bridge'
import { previewSpan } from '../preview.span.helpers'
import {
  ANALYSIS_START,
  CALL_FIGURES,
  FAST_TIER_ERROR,
  FINDINGS,
  INSTRUCTIONS_MADE,
  LOCAL_COUNTS,
  PART_TEXT,
  PROFILE,
  PROMPT_VERSIONS,
  STATIC_MADE,
  STEP_SAMPLES,
  SUGGESTION_TEXTS,
  SYSTEM_PROMPT
} from './preview.analysis.constants'
import type { StepSample, SuggestionText } from './preview.analysis.types'

/** One suggestion as the model answers it: the case it declares, the text it replaces, its replacement and why. */
function answered([kind, , from, to, why]: SuggestionText) {
  return {
    type: 'track-change',
    anchor: from,
    suggestedText: to,
    justification: why,
    category: 'style',
    severity: 'low',
    kind
  }
}

/** What a model call answered, as JSON the way the model returns it: the suggestions it made, cycling through the sample texts. */
function answerOf(step: string, part: number, made: number): string {
  const count = step === 'instructions' ? (INSTRUCTIONS_MADE[part] ?? 0) : made
  const suggestions = Array.from({ length: count }, (_, at) =>
    answered(SUGGESTION_TEXTS[at % SUGGESTION_TEXTS.length]!)
  )
  return JSON.stringify({ suggestions, cleanPatterns: [], conventions: [] })
}

/** What a local step recorded as its input and output, as the backend writes them (JSON), or nothing for a model call. */
function localTexts(step: string, part: number): [string | null, string | null] {
  const { findings, stored } = LOCAL_COUNTS[part] ?? { findings: 0, stored: 0 }
  const suggestions = Array.from({ length: stored }, () => ({}))
  if (step === 'load-profile') return [JSON.stringify({ documentKey: '7f3a' }), JSON.stringify(PROFILE)]
  if (step === 'static-check')
    return [
      JSON.stringify({ text: PART_TEXT }),
      JSON.stringify(Array.from({ length: findings }, (_, index) => FINDINGS[index % FINDINGS.length]))
    ]
  if (step === 'save')
    return [
      JSON.stringify({ suggestions, passThrough: [], findings: [] }),
      JSON.stringify({ suggestions, cleanPatterns: [], conventions: [] })
    ]
  return [null, null]
}

/** The model call or local step the mockup describes for `sample`, with every column the record keeps. */
function spanOf([step, part, from, seconds]: StepSample, index: number): ObservabilitySpan {
  const figures = CALL_FIGURES[`${step}:${part}`]
  const started = ANALYSIS_START.getTime() + from * 1000
  const [input, output] = localTexts(step, part)
  const thousand = (value: number) => Math.round(value * 1000)
  // The first correction asked at the fast tier, which failed, and asked again without it.
  const failed = step === 'correction' && part === 1 && from === 19
  const retried = step === 'correction' && part === 1 && from === 25
  const tokens = (count: number) => (failed ? 0 : thousand(count))
  return previewSpan(
    {
      id: `s${index}`,
      step,
      part: part === 0 ? null : part - 1,
      chunkId: `c${part}`,
      analysisId: 'an-preview',
      documentKey: '7f3a',
      startedAt: new Date(started).toISOString(),
      endedAt: new Date(started + seconds * 1000).toISOString()
    },
    {
      promptVersion: PROMPT_VERSIONS[step] ?? null,
      ...(failed && { error: FAST_TIER_ERROR }),
      ...(input !== null && { input }),
      ...(output !== null && { output }),
      ...(figures && {
        kind: 'model' as const,
        firstTokenAt: new Date(started + seconds * 50).toISOString(),
        provider: 'anthropic',
        model: 'claude-sonnet-5-5',
        responseId: `resp_01H${index}`,
        stopReason: failed ? 'error' : 'stop',
        system: SYSTEM_PROMPT,
        input: PART_TEXT,
        output: failed ? null : answerOf(step, part, figures[4]),
        inputTokens: tokens(figures[0]),
        outputTokens: tokens(figures[2]),
        cacheReadTokens: tokens(figures[1]),
        cacheWriteTokens: 0,
        reasoningTokens: tokens(figures[2] * 0.3),
        cost: failed ? 0 : figures[3],
        fastTier: !retried
      })
    }
  )
}

/** A finding of the static check the correction passed through as a suggestion of its own: a comment with no case. */
function staticOf(
  span: ObservabilitySpan,
  index: number,
  position: number
): ObservabilityAnalysisDetail['suggestions'][number] {
  const finding = FINDINGS[position % FINDINGS.length]!
  return {
    id: `g${index}-${position}`,
    spanId: span.id,
    chunkId: span.chunkId!,
    part: span.part ?? 0,
    position,
    category: 'grammar',
    severity: 'medium',
    case: null,
    origin: 'static',
    body: { anchor: finding.text, justification: finding.message },
    decision: null
  }
}

/** The suggestions each model call of the mockup made, cycling through the sample texts. */
function suggestionsOf(spans: ObservabilitySpan[]): ObservabilityAnalysisDetail['suggestions'] {
  return spans.flatMap((span, index) => {
    const made =
      span.stopReason === 'error'
        ? 0
        : (CALL_FIGURES[`${span.step}:${span.part === null ? 0 : span.part + 1}`]?.[4] ?? 0)
    const passed =
      made > 0 ? Array.from({ length: STATIC_MADE }, (_, count) => staticOf(span, index, made + count)) : []
    return [
      ...Array.from({ length: made }, (_, count) => {
        const [kind, decision, from, to, why] = SUGGESTION_TEXTS[count % SUGGESTION_TEXTS.length]!
        return {
          id: `g${index}-${count}`,
          spanId: span.id,
          chunkId: span.chunkId!,
          part: span.part ?? 0,
          position: count,
          category: 'style',
          severity: 'low',
          case: kind,
          origin: 'model' as const,
          body: { anchor: from, suggestedText: to, justification: why },
          decision
        }
      }),
      ...passed
    ]
  })
}

/** The analysis the mockup draws, with invented text, whatever its id. */
export function previewAnalysis(): ObservabilityAnalysisDetail {
  const spans = STEP_SAMPLES.map((sample, index) => spanOf(sample, index))
  return {
    analysisId: 'an-preview',
    status: 'completed',
    documentKey: '7f3a',
    documentTitle: null,
    spans,
    suggestions: suggestionsOf(spans)
  }
}
