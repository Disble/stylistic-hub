import { describe, expect, it } from 'vitest'
import type { LlmProgress, LlmStepProgress } from '../../ports/llm'
import { createInquiryStepBuilder, inquiryStepsOf } from './index'
import type { InquiryStep } from './index'

/** One published snapshot of the steps, with the clock when it was published. */
interface Published {
  at: number
  steps: InquiryStep[]
}

/** A clock-driven builder that keeps every snapshot it publishes. */
function driver() {
  let now = 0
  const published: Published[] = []
  const builder = createInquiryStepBuilder(
    (state) => {
      published.push({ at: now, steps: inquiryStepsOf(state, now) })
    },
    () => now
  )
  return {
    published,
    builder,
    at(time: number, event: LlmProgress | LlmStepProgress) {
      now = time
      builder.handle(event)
    }
  }
}

/** The last snapshot published at or before `at`, or the last one. */
function snapshotAt(published: readonly Published[], at: number): InquiryStep[] {
  const matching = published.filter((entry) => entry.at <= at)
  return (matching.at(-1) ?? published.at(-1))?.steps ?? []
}

describe('createInquiryStepBuilder, parallel lookups and web results', () => {
  it('returns withdrawn writing time to the lookup that was still running, not the last one returned', () => {
    const run = driver()
    run.at(0, { type: 'round-start' })
    run.at(5, { type: 'round-end', outcome: 'ok', answer: false })
    run.at(10, { type: 'tool-start', id: 'slow', name: 'search_rae', input: { query: 'slow' } })
    run.at(12, { type: 'tool-start', id: 'fast', name: 'search_web', input: { query: 'fast' } })
    run.at(20, {
      type: 'tool-end',
      id: 'fast',
      name: 'search_web',
      outcome: 'ok',
      output: { outcome: 'not_found' }
    })
    run.at(30, {
      type: 'tool-end',
      id: 'slow',
      name: 'search_rae',
      outcome: 'ok',
      output: { outcome: 'not_found' }
    })
    run.at(35, { type: 'round-start' })
    run.at(40, { type: 'answer-start' })
    run.at(45, { type: 'round-end', outcome: 'ok', answer: false })
    expect(snapshotAt(run.published, 45)).toEqual([
      { kind: 'read_card', state: 'ok', durationMs: 10 },
      { kind: 'search_rae', state: 'running', durationMs: 35, query: 'slow' },
      { kind: 'search_web', state: 'ok', durationMs: 8, query: 'fast', result: 'Sin resultados' }
    ])
    run.at(50, { type: 'tool-start', id: 'next', name: 'search_web', input: { query: 'next' } })
    run.at(55, {
      type: 'tool-end',
      id: 'next',
      name: 'search_web',
      outcome: 'ok',
      output: { outcome: 'not_found' }
    })
    run.at(60, { type: 'round-start' })
    run.at(62, { type: 'answer-start' })
    run.at(65, { type: 'round-end', outcome: 'ok', answer: true })

    expect(run.published.at(-1)?.steps).toEqual([
      { kind: 'read_card', state: 'ok', durationMs: 10 },
      { kind: 'search_rae', state: 'ok', durationMs: 40, query: 'slow', result: 'Sin resultados' },
      { kind: 'search_web', state: 'ok', durationMs: 8, query: 'fast', result: 'Sin resultados' },
      { kind: 'search_web', state: 'ok', durationMs: 12, query: 'next', result: 'Sin resultados' },
      { kind: 'write_answer', state: 'ok', durationMs: 3 }
    ])
  })

  it('shows how many results a web search found', () => {
    const run = driver()
    run.at(0, { type: 'round-start' })
    run.at(1, { type: 'round-end', outcome: 'ok', answer: false })
    const outputs: [string, unknown][] = [
      ['one', { outcome: 'found', results: [{ title: 'A' }] }],
      ['many', { outcome: 'found', results: [{ title: 'A' }, { title: 'B' }] }],
      ['none', { outcome: 'not_found' }]
    ]
    outputs.forEach(([id, output], index) => {
      run.at(10 + index * 10, { type: 'tool-start', id, name: 'search_web', input: { query: id } })
      run.at(15 + index * 10, { type: 'tool-end', id, name: 'search_web', outcome: 'ok', output })
    })
    run.at(90, { type: 'round-start' })
    run.at(100, { type: 'answer-start' })
    run.at(110, { type: 'round-end', outcome: 'ok', answer: true })

    const resultOf = (query: string) =>
      run.published.at(-1)?.steps.find((step) => step.query === query)?.result
    expect(resultOf('one')).toBe('1 resultado')
    expect(resultOf('many')).toBe('2 resultados')
    expect(resultOf('none')).toBe('Sin resultados')
  })
})
