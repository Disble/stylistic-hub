import type { DuckDbRecorder } from '../../recorder'
import { modelSpan, saved } from './fixture'

/**
 * Two analyses with steps and one without (kept from before the record), over two days:
 * `a1` (document `doc-1`): two parts, each corrected by one model request, and a local step;
 * `a2` (document `doc-2`): an instructions request and a correction request the next day;
 * `a3`: a suggestion and no step.
 * The author's decisions: `g1` accepted, then rejected (the later one counts), `g3` accepted, `g4` rejected.
 */
export async function fill(recorder: DuckDbRecorder): Promise<void> {
  await recorder.recordSpan(
    modelSpan('s1', {
      analysisId: 'a1',
      chunkId: '0',
      part: 0,
      documentKey: 'doc-1',
      model: 'm-big',
      promptVersion: 'p1',
      startedAt: '2026-12-10T10:00:00.000Z',
      endedAt: '2026-12-10T10:00:04.000Z',
      inputTokens: 100,
      outputTokens: 50,
      cacheReadTokens: 10,
      cacheWriteTokens: 5,
      reasoningTokens: 7,
      cost: 0.5,
      inputCost: 0.2,
      outputCost: 0.25,
      cacheReadCost: 0.03,
      cacheWriteCost: 0.02,
      system: 'system one',
      input: 'Ñandú come BAYAS. '.repeat(20),
      output: '{"suggestions":[]}'
    })
  )
  await recorder.recordSpan(
    modelSpan('s2', {
      analysisId: 'a1',
      chunkId: '0',
      part: 1,
      documentKey: 'doc-1',
      model: 'm-small',
      promptVersion: 'p2',
      startedAt: '2026-12-10T10:01:00.000Z',
      endedAt: '2026-12-10T10:01:10.000Z',
      inputTokens: 200,
      outputTokens: 100,
      cost: 1,
      inputCost: 0.4,
      outputCost: 0.6,
      input: 'second part',
      output: 'Respuesta con TILDE'
    })
  )
  await recorder.recordSpan({
    id: 's3',
    kind: 'local',
    step: 'static-check',
    analysisId: 'a1',
    chunkId: '0',
    part: 0,
    documentKey: 'doc-1',
    startedAt: '2026-12-10T10:00:05.000Z',
    endedAt: '2026-12-10T10:00:06.000Z',
    input: '{}',
    output: '{}'
  })
  await recorder.recordSpan(
    modelSpan('s4', {
      analysisId: 'a2',
      chunkId: '0',
      part: 0,
      documentKey: 'doc-2',
      step: 'instructions',
      model: 'm-big',
      promptVersion: 'p1',
      startedAt: '2026-12-11T09:00:00.000Z',
      endedAt: '2026-12-11T09:00:05.000Z',
      inputTokens: 40,
      outputTokens: 10,
      cost: 0.1,
      inputCost: 0.04,
      outputCost: 0.06,
      input: 'instructions prompt',
      output: 'x'
    })
  )
  await recorder.recordSpan(
    modelSpan('s5', {
      analysisId: 'a2',
      chunkId: '0',
      part: 0,
      documentKey: 'doc-2',
      model: 'm-big',
      promptVersion: 'p1',
      startedAt: '2026-12-11T09:01:00.000Z',
      endedAt: '2026-12-11T09:01:03.000Z',
      inputTokens: 60,
      outputTokens: 20,
      cost: 0.2,
      inputCost: 0.12,
      outputCost: 0.08,
      input: 'third prompt',
      output: 'x'
    })
  )
  await recorder.recordSuggestions([
    saved('g1', { position: 0, case: 'error', body: '{"anchor":"voseo"}' }),
    saved('g2', { position: 1, case: 'mejora', body: '{"anchor":"tilde"}' }),
    saved('g3', { part: 1, case: 'error', body: '{"anchor":"coma"}' }),
    saved('g4', { analysisId: 'a2', case: 'variante', origin: 'static', body: '{"anchor":"voseo"}' }),
    saved('h1', { analysisId: 'a3', case: null, origin: null, body: '{"anchor":"vieja"}' })
  ])
  // The later decision is written first: the latest one counts, not the last one written.
  await recorder.recordDecision({
    id: 'd1',
    suggestionId: 'g1',
    action: 'reject',
    hasComment: true,
    createdAt: '2026-12-10T12:00:00.000Z'
  })
  await recorder.recordDecision({
    id: 'd2',
    suggestionId: 'g1',
    action: 'accept',
    hasComment: false,
    createdAt: '2026-12-10T11:00:00.000Z'
  })
  await recorder.recordDecision({
    id: 'd3',
    suggestionId: 'g3',
    action: 'accept',
    hasComment: false,
    createdAt: '2026-12-10T11:00:00.000Z'
  })
  await recorder.recordDecision({
    id: 'd4',
    suggestionId: 'g4',
    action: 'reject',
    hasComment: false,
    createdAt: '2026-12-11T10:00:00.000Z'
  })
}
