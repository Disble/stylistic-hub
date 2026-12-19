import type { ObservabilityAnalysisDetail, ObservabilitySpan } from '../../../shared/bridge'

/**
 * An analysis of the invented record: one part with two local steps, two model calls (the correction asked twice, the
 * first at the fast tier, which failed) and a save, then a model call outside the parts. It lasts 136 seconds; the instructions answered two suggestions of their own, the correction wrote three and the static check found one
 * more, and one more suggestion has no step.
 */
export function analysisDetail(): ObservabilityAnalysisDetail {
  const START = Date.UTC(2026, 11, 18, 9, 42)

  /** A step of the invented analysis that began `from` seconds in and lasted `seconds`; what it did not record is null. */
  function span(
    id: string,
    kind: ObservabilitySpan['kind'],
    step: string,
    from: number,
    seconds: number,
    part: number | null,
    rest: Partial<ObservabilitySpan> = {}
  ): ObservabilitySpan {
    return {
      id,
      kind,
      step,
      part,
      startedAt: new Date(START + from * 1000).toISOString(),
      endedAt: new Date(START + (from + seconds) * 1000).toISOString(),
      analysisId: 'an-1',
      chunkId: 'c-1',
      documentKey: '7f3a91c2d0',
      firstTokenAt: null,
      provider: null,
      model: null,
      promptVersion: null,
      responseId: null,
      stopReason: null,
      error: null,
      system: null,
      input: null,
      output: null,
      inputTokens: null,
      outputTokens: null,
      cacheReadTokens: null,
      cacheWriteTokens: null,
      reasoningTokens: null,
      cost: null,
      inputCost: null,
      outputCost: null,
      cacheReadCost: null,
      cacheWriteCost: null,
      fastTier: null,
      ...rest
    }
  }

  return {
    analysisId: 'an-1',
    status: 'completed',
    documentKey: '7f3a91c2d0',
    documentTitle: null,
    spans: [
      span('s1', 'local', 'load-profile', 0, 0.3, 0, {
        input: '{"documentKey":"7f3a91c2d0"}',
        output: '"# Style profile"'
      }),
      span('s2', 'local', 'static-check', 0.3, 0.5, 0, {
        input: '{"text":"Habían muchas razones para quedarse."}',
        output: '[{"rule":"HABER_IMPERSONAL"},{"rule":"REDUNDANCIA"}]'
      }),
      span('s3', 'model', 'instructions', 1, 18, 0, {
        model: 'claude-sonnet-5-5',
        promptVersion: '3f1c9a2',
        fastTier: true,
        inputTokens: 4100,
        cacheReadTokens: 8900,
        outputTokens: 1200,
        reasoningTokens: 360,
        cacheWriteTokens: 0,
        cost: 0.04,
        stopReason: 'stop',
        firstTokenAt: new Date(START + 1900).toISOString(),
        responseId: 'resp_01H3',
        system: 'You are a careful copy editor.',
        input: 'Habían muchas razones para quedarse.',
        output: JSON.stringify({
          suggestions: [
            {
              type: 'track-change',
              anchor: 'Habían muchas razones',
              suggestedText: 'Había muchas razones',
              justification: 'Haber impersonal va en singular.',
              category: 'grammar',
              severity: 'high',
              kind: 'error'
            },
            {
              type: 'comment-only',
              anchor: 'quedarse',
              justification: 'Revisar el registro de este párrafo.',
              category: 'style',
              severity: 'low'
            }
          ]
        })
      }),
      span('s4a', 'model', 'correction', 19, 6, 0, {
        model: 'claude-sonnet-5-5',
        promptVersion: 'a41c9e2',
        fastTier: true,
        stopReason: 'error',
        error: 'The provider refused the fast tier.',
        inputTokens: 0,
        outputTokens: 0,
        cacheReadTokens: 0,
        cacheWriteTokens: 0,
        reasoningTokens: 0,
        cost: 0
      }),
      span('s4', 'model', 'correction', 25, 37, 0, {
        model: 'claude-sonnet-5-5',
        promptVersion: 'a41c9e2',
        fastTier: false,
        inputTokens: 6400,
        cacheReadTokens: 11_200,
        outputTokens: 2200,
        reasoningTokens: 0,
        cacheWriteTokens: 0,
        cost: 0.07,
        stopReason: 'stop',
        firstTokenAt: new Date(START + 27_000).toISOString(),
        responseId: 'resp_01H4',
        output: '{ "suggestions": [3] }'
      }),
      span('s5', 'local', 'save', 62, 0.3, 0, {
        input: '{"suggestions":[{},{},{}],"passThrough":[],"findings":[]}',
        output: '{"suggestions":[{},{},{}],"cleanPatterns":[],"conventions":[]}'
      }),
      span('s6', 'model', 'profile-update', 124, 12, null, {
        model: 'claude-sonnet-5-5',
        promptVersion: '77b0d14',
        inputTokens: 2400,
        cacheReadTokens: 2900,
        outputTokens: 800,
        cost: 0.02
      })
    ],
    suggestions: [
      suggestion('g1', 's4', 'error', 'accept', {
        anchor: 'Habían muchas razones',
        suggestedText: 'Había muchas razones',
        justification: 'Haber impersonal va en singular.'
      }),
      suggestion('g2', 's4', 'mejora', 'reject', {
        anchor: 'Comenzó a empezar a caminar',
        suggestedText: 'Empezó a caminar',
        justification: 'Redundancia.'
      }),
      suggestion('g3', 's4', 'variante', null, {
        anchor: 'El día de hoy',
        suggestedText: 'Hoy',
        justification: 'Forma más breve; ambas son válidas.'
      }),
      suggestion('g4', 's4', null, null, { justification: 'Revisar el registro de este párrafo.' }, 'static'),
      suggestion('g5', null, 'error', 'accept', { anchor: 'a', suggestedText: 'b', justification: 'c' })
    ]
  }

  /** A suggestion of the invented analysis, made by the step `spanId`. */
  function suggestion(
    id: string,
    spanId: string | null,
    kind: 'error' | 'mejora' | 'variante' | null,
    decision: 'accept' | 'reject' | null,
    body: Record<string, unknown>,
    origin: 'model' | 'static' = 'model'
  ): ObservabilityAnalysisDetail['suggestions'][number] {
    return {
      id,
      spanId,
      chunkId: 'c-1',
      part: 0,
      position: 0,
      category: 'style',
      severity: 'low',
      case: kind,
      origin,
      body,
      decision
    }
  }
}
