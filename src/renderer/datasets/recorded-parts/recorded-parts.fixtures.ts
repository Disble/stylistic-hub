import { vi } from 'vitest'
import type {
  ObservabilityAnalysisDetail,
  ObservabilityAnalysisItem,
  ObservabilityDetailSuggestion,
  ObservabilitySpan
} from '../../../shared/bridge'
import { fakeHub } from '../../fake-hub'

/**
 * An analysis of the invented record with every step recorded: two parts, three suggestions. The first part has a
 * suggestion the author accepted and one rejected, the second a comment from a static finding nobody decided on.
 */
export function recordedDetail(): ObservabilityAnalysisDetail {
  const first =
    'The rain began before dawn. Irene climbed up the hill slowly.\nAt the moment when she reached the door, she heard voices.'
  const second = 'A short second part.'

  /** A step of the invented analysis; what a step does not record is null. */
  function span(
    id: string,
    step: string,
    part: number,
    rest: Partial<ObservabilitySpan> = {}
  ): ObservabilitySpan {
    const model = step === 'correction'
    return {
      id,
      kind: model ? 'model' : 'local',
      step,
      part,
      chunkId: 'c-1',
      analysisId: 'an-1',
      documentKey: 'doc-1',
      startedAt: new Date(Date.UTC(2026, 11, 17, 19, 5, part * 10 + 1)).toISOString(),
      endedAt: new Date(Date.UTC(2026, 11, 17, 19, 5, part * 10 + 5)).toISOString(),
      firstTokenAt: null,
      provider: null,
      model: model ? 'model-x' : null,
      promptVersion: model ? 'a1b2c3d' : null,
      responseId: null,
      stopReason: null,
      error: null,
      system: model ? 'You are a careful copy editor.' : null,
      input: null,
      output: null,
      inputTokens: model ? 9000 : null,
      outputTokens: model ? 2100 : null,
      cacheReadTokens: model ? 800 : null,
      cacheWriteTokens: null,
      reasoningTokens: null,
      cost: model ? 0.09 : null,
      inputCost: null,
      outputCost: null,
      cacheReadCost: null,
      cacheWriteCost: null,
      fastTier: null,
      ...rest
    }
  }

  /** The four steps of a part, the correction a model call; `text` is what the static check received. */
  function steps(part: number, text: string, answered: string): ObservabilitySpan[] {
    return [
      span(`p${part}-load`, 'load-profile', part, { input: '{}', output: '"# Profile"' }),
      span(`p${part}-check`, 'static-check', part, {
        input: JSON.stringify({ text }),
        output: '[{"rule":"WORDY"}]'
      }),
      span(`p${part}-fix`, 'correction', part, { input: text, output: answered }),
      span(`p${part}-save`, 'save', part, { input: '{}', output: '{}' })
    ]
  }

  /** A suggestion of the invented analysis, written for `context` and `anchor`. */
  function suggestion(
    id: string,
    part: number,
    position: number,
    body: Record<string, unknown>,
    rest: Partial<ObservabilityDetailSuggestion> = {}
  ): ObservabilityDetailSuggestion {
    return {
      id,
      spanId: `p${part}-fix`,
      chunkId: 'c-1',
      part,
      position,
      category: 'estilo',
      severity: 'low',
      case: null,
      origin: 'model',
      body,
      decision: null,
      ...rest
    }
  }

  return {
    analysisId: 'an-1',
    status: 'completed',
    documentKey: 'doc-1',
    documentTitle: 'Chapter notes',
    spans: [
      ...steps(0, first, '[{"original":"climbed up the hill","replacement":"climbed the hill"}]'),
      ...steps(1, second, '[]')
    ],
    suggestions: [
      suggestion(
        's-1',
        0,
        0,
        {
          type: 'track-change',
          context: 'Irene climbed up the hill slowly.',
          anchor: 'climbed up the hill',
          suggestedText: 'climbed the hill',
          justification: 'Up is already in the verb.'
        },
        { decision: 'accept' }
      ),
      suggestion(
        's-2',
        0,
        1,
        {
          type: 'track-change',
          context: 'At the moment when she reached the door',
          anchor: 'At the moment when',
          suggestedText: 'When',
          justification: 'A shorter form.'
        },
        { decision: 'reject' }
      ),
      suggestion(
        's-3',
        1,
        0,
        {
          type: 'comment-only',
          context: 'A short second part.',
          anchor: 'short',
          justification: 'Check the tone.'
        },
        { origin: 'static' }
      )
    ]
  }
}

/**
 * A hub whose record holds three analyses: one with every step, one that failed in its first part, and one kept from
 * before the record, which holds no step and fails when its steps are asked for. Each read is a spy.
 */
export function datasetsHub(overrides: Parameters<typeof fakeHub>[0] = {}) {
  /** An analysis of the record's list. */
  function item(id: string, rest: Partial<ObservabilityAnalysisItem>): ObservabilityAnalysisItem {
    return {
      analysisId: id,
      startedAt: '2026-12-17T19:05:00.000Z',
      status: 'completed',
      documentKey: 'doc-1',
      documentTitle: 'Chapter notes',
      parts: 2,
      requests: 2,
      durationMs: 40_000,
      tokens: 12_000,
      cost: 0.09,
      suggestions: 3,
      accepted: 1,
      rejected: 1,
      ...rest
    }
  }

  /** The same analysis with only the first two steps of its first part, and nothing of the second: it failed there. */
  const brokenDetail = (): ObservabilityAnalysisDetail => ({
    ...recordedDetail(),
    analysisId: 'an-2',
    status: 'failed',
    spans: recordedDetail().spans.slice(0, 2),
    suggestions: []
  })

  const items = [
    item('an-1', {}),
    item('an-2', {
      status: 'failed',
      documentTitle: 'Failed draft',
      suggestions: 0,
      accepted: 0,
      rejected: 0
    }),
    item('an-3', { startedAt: null, status: null, documentTitle: null, documentKey: null, parts: 0 })
  ]
  const analyses = vi.fn(() => Promise.resolve({ items, total: items.length }))
  const analysis = vi.fn((id: string) => {
    if (id === 'an-1') return Promise.resolve(recordedDetail())
    if (id === 'an-2') return Promise.resolve(brokenDetail())
    return Promise.reject(new Error('Nothing was recorded for this analysis.'))
  })
  window.hub = fakeHub({ ...overrides, observability: { analyses, analysis } })
  return { analyses, analysis }
}
