import { describe, expect, it, vi } from 'vitest'
import type { LlmProgress, LlmStepProgress } from '../../ports/llm'
import { createInquiryStepBuilder, inquiryElapsedOf, inquiryStepsOf } from './index'
import type { InquiryStep, InquiryStepRecord } from './index'

/** A record with a fixed start and optional end. */
function record(overrides: Partial<InquiryStepRecord> = {}): InquiryStepRecord {
  return {
    key: 'read_card',
    kind: 'read_card',
    state: 'ok',
    startedAt: 1000,
    endedAt: 1400,
    ...overrides
  }
}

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

/**
 * The invariants every run must keep: listed steps never disappear or reorder, only one step runs
 * at a time (up to `maxRunning` for parallel tools), and the last snapshot has no running step.
 */
function expectSnapshotsHold(published: readonly Published[], maxRunning = 1) {
  for (let index = 0; index < published.length; index += 1) {
    const steps = published[index]?.steps ?? []
    const previous = published[index - 1]?.steps ?? []
    expect(steps.length).toBeGreaterThanOrEqual(previous.length)
    previous.forEach((step, position) => {
      expect(steps[position]?.kind).toBe(step.kind)
    })
    const running = steps.filter((step) => step.state === 'running').length
    expect(running).toBeLessThanOrEqual(maxRunning)
    if (index < published.length - 1) expect(running).toBeGreaterThanOrEqual(1)
  }
  const last = published.at(-1)?.steps ?? []
  expect(last.some((step) => step.state === 'running')).toBe(false)
}

/** The sum of the final step durations. */
function totalDuration(published: readonly Published[]): number {
  return (published.at(-1)?.steps ?? []).reduce((sum, step) => sum + step.durationMs, 0)
}

describe('inquiryStepsOf', () => {
  it('answers an empty list for nothing, and computes running and ended durations', () => {
    expect(inquiryStepsOf(null, 2000)).toEqual([])
    expect(
      inquiryStepsOf(
        [
          record({ key: 'read', kind: 'read_card', durationMs: 250 }),
          record({ key: 'run', kind: 'write_answer', state: 'running', endedAt: undefined }),
          record({ key: 'tool', kind: 'search_rae', query: 'tilde', result: '2 resultados' })
        ],
        2000
      )
    ).toEqual([
      { kind: 'read_card', state: 'ok', durationMs: 250 },
      { kind: 'write_answer', state: 'running', durationMs: 1000 },
      { kind: 'search_rae', state: 'ok', durationMs: 400, query: 'tilde', result: '2 resultados' }
    ])
  })

  it('never reports a negative duration', () => {
    expect(inquiryStepsOf([record({ startedAt: 2000, endedAt: 1000 })], 3000)).toEqual([
      { kind: 'read_card', state: 'ok', durationMs: 0 }
    ])
  })
})

describe('inquiryElapsedOf', () => {
  it('measures the real span of the question, not the sum of overlapping steps', () => {
    expect(inquiryElapsedOf(null)).toBe(0)
    expect(inquiryElapsedOf([])).toBe(0)
    expect(
      inquiryElapsedOf(
        [
          record({ startedAt: 100, endedAt: 200 }),
          record({ startedAt: 150, endedAt: 400 }),
          record({ startedAt: 400, endedAt: undefined })
        ],
        500
      )
    ).toBe(400)
  })
})

describe('createInquiryStepBuilder, whole time and steps', () => {
  it('keeps two lookups running through the slow rounds that read their results', () => {
    const run = driver()
    run.at(0, { type: 'round-start' })
    run.at(50, { type: 'round-end', outcome: 'ok', answer: false })
    run.at(60, { type: 'tool-start', id: 'one', name: 'search_rae', input: { query: 'uno' } })
    run.at(80, {
      type: 'tool-end',
      id: 'one',
      name: 'search_rae',
      outcome: 'ok',
      output: { outcome: 'found', results: [{ title: 'A' }, { title: 'B' }] }
    })
    run.at(100, { type: 'round-start' })
    run.at(200, { type: 'round-end', outcome: 'ok', answer: false })
    expect(snapshotAt(run.published, 200)).toEqual([
      { kind: 'read_card', state: 'ok', durationMs: 60 },
      { kind: 'search_rae', state: 'running', durationMs: 140, query: 'uno' }
    ])
    run.at(210, { type: 'tool-start', id: 'two', name: 'read_rae_entry', input: { query: 'dos' } })
    run.at(300, { type: 'round-start' })
    run.at(350, { type: 'answer-start' })
    run.at(360, { type: 'round-end', outcome: 'ok', answer: true })

    expectSnapshotsHold(run.published)
    expect(run.published.at(-1)?.steps).toEqual([
      { kind: 'read_card', state: 'ok', durationMs: 60 },
      { kind: 'search_rae', state: 'ok', durationMs: 150, query: 'uno', result: '2 resultados' },
      { kind: 'read_rae_entry', state: 'ok', durationMs: 140, query: 'dos' },
      { kind: 'write_answer', state: 'ok', durationMs: 10 }
    ])
    expect(totalDuration(run.published)).toBe(360)
  })

  it('shows a failed lookup as running through the reading round, then error with no result', () => {
    const run = driver()
    run.at(0, { type: 'round-start' })
    run.at(5, { type: 'round-end', outcome: 'ok', answer: false })
    run.at(10, { type: 'tool-start', id: 'fail', name: 'search_web', input: { query: 'q' } })
    run.at(20, { type: 'tool-end', id: 'fail', name: 'search_web', outcome: 'error' })
    run.at(30, { type: 'round-start' })
    expect(snapshotAt(run.published, 30)).toEqual([
      { kind: 'read_card', state: 'ok', durationMs: 10 },
      { kind: 'search_web', state: 'running', durationMs: 20, query: 'q' }
    ])
    run.at(40, { type: 'answer-start' })
    run.at(45, { type: 'round-end', outcome: 'ok', answer: true })

    expectSnapshotsHold(run.published)
    expect(run.published.at(-1)?.steps).toEqual([
      { kind: 'read_card', state: 'ok', durationMs: 10 },
      { kind: 'search_web', state: 'error', durationMs: 30, query: 'q' },
      { kind: 'write_answer', state: 'ok', durationMs: 5 }
    ])
    expect(totalDuration(run.published)).toBe(45)
  })

  it('closes each parallel tool as it returns, and the last one takes the reading round', () => {
    const run = driver()
    run.at(0, { type: 'round-start' })
    run.at(5, { type: 'round-end', outcome: 'ok', answer: false })
    run.at(10, { type: 'tool-start', id: 'a', name: 'search_rae', input: { query: 'a' } })
    run.at(12, { type: 'tool-start', id: 'b', name: 'read_rae_entry', input: { query: 'b' } })
    expect(snapshotAt(run.published, 12).filter((step) => step.state === 'running')).toHaveLength(2)
    run.at(20, {
      type: 'tool-end',
      id: 'a',
      name: 'search_rae',
      outcome: 'ok',
      output: { outcome: 'found', results: [{ title: 'A' }] }
    })
    expect(snapshotAt(run.published, 20)).toEqual([
      { kind: 'read_card', state: 'ok', durationMs: 10 },
      { kind: 'search_rae', state: 'ok', durationMs: 10, query: 'a', result: '1 resultado' },
      { kind: 'read_rae_entry', state: 'running', durationMs: 8, query: 'b' }
    ])
    run.at(30, {
      type: 'tool-end',
      id: 'b',
      name: 'read_rae_entry',
      outcome: 'ok',
      output: { outcome: 'found', entries: [{ title: 'b' }] }
    })
    expect(snapshotAt(run.published, 30).at(-1)).toEqual({
      kind: 'read_rae_entry',
      state: 'running',
      durationMs: 18,
      query: 'b'
    })
    run.at(35, { type: 'round-start' })
    run.at(40, { type: 'answer-start' })
    run.at(45, { type: 'round-end', outcome: 'ok', answer: true })

    expectSnapshotsHold(run.published, 2)
    expect(run.published.at(-1)?.steps).toEqual([
      { kind: 'read_card', state: 'ok', durationMs: 10 },
      { kind: 'search_rae', state: 'ok', durationMs: 10, query: 'a', result: '1 resultado' },
      { kind: 'read_rae_entry', state: 'ok', durationMs: 28, query: 'b', result: 'b' },
      { kind: 'write_answer', state: 'ok', durationMs: 5 }
    ])
    expect(totalDuration(run.published)).toBeGreaterThan(45)
    expect(inquiryElapsedOf(run.builder.state(), 45)).toBe(45)
  })

  it('handles a cut answer and a forced final round without duplicates', () => {
    const run = driver()
    run.at(0, { type: 'round-start' })
    run.at(10, { type: 'round-end', outcome: 'ok', answer: false })
    run.at(10, { type: 'round-start' })
    run.at(15, { type: 'answer-start' })
    run.at(20, { type: 'round-end', outcome: 'ok', answer: true })

    expectSnapshotsHold(run.published)
    expect(run.published.at(-1)?.steps).toEqual([
      { kind: 'read_card', state: 'ok', durationMs: 15 },
      { kind: 'write_answer', state: 'ok', durationMs: 5 }
    ])
    expect(totalDuration(run.published)).toBe(20)
  })

  it('splits a no-tools round into reading the card and writing the answer when writing starts', () => {
    const run = driver()
    run.at(0, { type: 'round-start' })
    run.at(3, { type: 'answer-start' })
    run.at(8, { type: 'round-end', outcome: 'ok', answer: true })

    expectSnapshotsHold(run.published)
    expect(run.published.at(-1)?.steps).toEqual([
      { kind: 'read_card', state: 'ok', durationMs: 3 },
      { kind: 'write_answer', state: 'ok', durationMs: 5 }
    ])
    expect(totalDuration(run.published)).toBe(8)
  })

  it('falls back to the round start when the provider reports no early writing event', () => {
    const run = driver()
    run.at(0, { type: 'round-start' })
    run.at(5, { type: 'round-end', outcome: 'ok', answer: false })
    run.at(10, { type: 'tool-start', id: 'x', name: 'read_rae_entry', input: { query: 'x' } })
    run.at(20, {
      type: 'tool-end',
      id: 'x',
      name: 'read_rae_entry',
      outcome: 'ok',
      output: { outcome: 'found', entries: [{ title: 'x' }] }
    })
    run.at(30, { type: 'round-start' })
    expect(snapshotAt(run.published, 30).at(-1)).toMatchObject({
      kind: 'read_rae_entry',
      state: 'running'
    })
    run.at(50, { type: 'round-end', outcome: 'ok', answer: true })

    expectSnapshotsHold(run.published)
    expect(run.published.at(-1)?.steps).toEqual([
      { kind: 'read_card', state: 'ok', durationMs: 10 },
      { kind: 'read_rae_entry', state: 'ok', durationMs: 20, query: 'x', result: 'x' },
      { kind: 'write_answer', state: 'ok', durationMs: 20 }
    ])
    expect(totalDuration(run.published)).toBe(50)
  })

  it('keeps the listed card with zero duration when no-tools provider reports no early writing', () => {
    const run = driver()
    run.at(0, { type: 'round-start' })
    run.at(10, { type: 'round-end', outcome: 'ok', answer: true })

    expectSnapshotsHold(run.published)
    expect(run.published.at(-1)?.steps).toEqual([
      { kind: 'read_card', state: 'ok', durationMs: 0 },
      { kind: 'write_answer', state: 'ok', durationMs: 10 }
    ])
    expect(totalDuration(run.published)).toBe(10)
  })

  it('marks a round error and ignores unknown or unmatched events without inventing steps', () => {
    const report = vi.fn()
    const builder = createInquiryStepBuilder(report, () => 1000)
    for (const event of [
      { type: 'thinking-start' },
      { type: 'thinking-delta', text: 'hm' },
      { type: 'checking' },
      { type: 'writing' },
      { type: 'round-end', outcome: 'ok', answer: true },
      { type: 'tool-end', id: 'missing', name: 'search_rae', outcome: 'ok' },
      { type: 'tool-start', id: 'unknown', name: 'nope', input: { query: 'q' } },
      { type: 'answer-start' }
    ] as (LlmProgress | LlmStepProgress)[]) {
      builder.handle(event)
    }
    expect(builder.state()).toEqual([])
    expect(report).not.toHaveBeenCalled()

    builder.handle({ type: 'round-start' })
    builder.handle({ type: 'round-end', outcome: 'error', answer: false })
    expect(inquiryStepsOf(builder.state(), 2000)).toEqual([
      { kind: 'read_card', state: 'running', durationMs: 1000 }
    ])
  })

  it('withdraws the earlier writing when the final answer starts again, keeping one write step', () => {
    const run = driver()
    run.at(0, { type: 'round-start' })
    run.at(2, { type: 'answer-start' })
    run.at(3, { type: 'answer-start' })
    run.at(5, { type: 'round-end', outcome: 'ok', answer: true })
    run.at(6, { type: 'round-start' })
    run.at(7, { type: 'answer-start' })
    run.at(8, { type: 'round-end', outcome: 'ok', answer: true })

    expect(run.published.at(-1)?.steps).toEqual([
      { kind: 'read_card', state: 'ok', durationMs: 3 },
      { kind: 'write_answer', state: 'ok', durationMs: 2 }
    ])
  })

  it('withdraws an early write_answer when a lookup follows, returning its time to the card', () => {
    const run = driver()
    run.at(0, { type: 'round-start' })
    run.at(5, { type: 'answer-start' })
    run.at(10, { type: 'round-end', outcome: 'ok', answer: false })
    run.at(15, { type: 'tool-start', id: 'lookup', name: 'search_rae', input: { query: 'q' } })
    run.at(20, {
      type: 'tool-end',
      id: 'lookup',
      name: 'search_rae',
      outcome: 'ok',
      output: { outcome: 'not_found' }
    })
    run.at(25, { type: 'round-start' })
    run.at(30, { type: 'answer-start' })
    run.at(35, { type: 'round-end', outcome: 'ok', answer: true })

    expect(run.published.at(-1)?.steps).toEqual([
      { kind: 'read_card', state: 'ok', durationMs: 15 },
      { kind: 'search_rae', state: 'ok', durationMs: 15, query: 'q', result: 'Sin resultados' },
      { kind: 'write_answer', state: 'ok', durationMs: 5 }
    ])
    expect(totalDuration(run.published)).toBe(35)
  })

  it('also withdraws an early write_answer when a tool starts before the round closes', () => {
    const run = driver()
    run.at(0, { type: 'round-start' })
    run.at(2, { type: 'answer-start' })
    run.at(5, { type: 'tool-start', id: 'lookup', name: 'search_web', input: { query: 'q' } })
    run.at(10, {
      type: 'tool-end',
      id: 'lookup',
      name: 'search_web',
      outcome: 'ok',
      output: { outcome: 'not_found' }
    })
    run.at(15, { type: 'round-start' })
    run.at(20, { type: 'answer-start' })
    run.at(25, { type: 'round-end', outcome: 'ok', answer: true })

    expect(run.published.at(-1)?.steps).toEqual([
      { kind: 'read_card', state: 'ok', durationMs: 5 },
      { kind: 'search_web', state: 'ok', durationMs: 15, query: 'q', result: 'Sin resultados' },
      { kind: 'write_answer', state: 'ok', durationMs: 5 }
    ])
  })

  it('handles tool input without a query and every malformed output shape', () => {
    const run = driver()
    run.at(0, { type: 'round-start' })
    run.at(1, { type: 'round-end', outcome: 'ok', answer: false })
    run.at(2, { type: 'tool-start', id: 'no-input', name: 'search_web', input: undefined })
    run.at(3, { type: 'tool-end', id: 'no-input', name: 'search_web', outcome: 'ok' })
    run.at(4, { type: 'tool-start', id: 'empty-query', name: 'search_web', input: { query: '' } })
    run.at(5, { type: 'tool-end', id: 'empty-query', name: 'search_web', outcome: 'ok' })
    const cases: [string, string, unknown][] = [
      ['string', 'search_web', 'texto'],
      ['one', 'search_rae', { outcome: 'found', results: [{}] }],
      ['none', 'search_web', { outcome: 'not_found' }],
      ['empty', 'search_rae', { outcome: 'found', results: [] }],
      ['bad', 'search_rae', { outcome: 'other' }],
      ['null', 'search_web', null],
      ['entries', 'read_rae_entry', { outcome: 'found', entries: [{ title: 'Título' }] }],
      ['empty-entries', 'read_rae_entry', { outcome: 'found', entries: [] }],
      ['empty-title', 'read_rae_entry', { outcome: 'found', entries: [{ title: '' }] }],
      ['bad-entries', 'read_rae_entry', { outcome: 'found', entries: 'no' }],
      ['bad-title', 'read_rae_entry', { outcome: 'found', entries: [{ title: 3 }] }],
      ['no-results', 'search_web', { outcome: 'found' }]
    ]
    cases.forEach(([id, name, output], index) => {
      run.at(10 + index * 10, { type: 'tool-start', id, name, input: { query: id } })
      run.at(15 + index * 10, { type: 'tool-end', id, name, outcome: 'ok', output })
      if (index < cases.length - 1) {
        run.at(16 + index * 10, { type: 'tool-start', id: 'next', name: 'search_web', input: {} })
        run.at(17 + index * 10, { type: 'tool-end', id: 'next', name: 'search_web', outcome: 'ok' })
      }
    })
    run.at(500, { type: 'answer-start' })
    run.at(510, { type: 'round-end', outcome: 'ok', answer: true })

    const steps = run.published.at(-1)?.steps ?? []
    const byQuery = (query: string) => steps.find((step) => step.query === query)
    expect(byQuery('one')?.result).toBe('1 resultado')
    expect(byQuery('none')?.result).toBe('Sin resultados')
    expect(byQuery('empty')?.result).toBe('0 resultados')
    expect(byQuery('string')?.result).toBeUndefined()
    expect(byQuery('bad')?.result).toBeUndefined()
    expect(byQuery('null')?.result).toBeUndefined()
    expect(byQuery('entries')?.result).toBe('Título')
    expect(byQuery('empty-entries')?.result).toBeUndefined()
    expect(byQuery('empty-title')?.result).toBeUndefined()
    expect(byQuery('bad-entries')?.result).toBeUndefined()
    expect(byQuery('bad-title')?.result).toBeUndefined()
    expect(byQuery('no-results')?.result).toBeUndefined()
  })

  it('withdraws an early write_answer that followed a lookup, returning its time to the lookup', () => {
    const run = driver()
    run.at(0, { type: 'round-start' })
    run.at(5, { type: 'round-end', outcome: 'ok', answer: false })
    run.at(10, { type: 'tool-start', id: 'one', name: 'search_rae', input: { query: 'q' } })
    run.at(15, {
      type: 'tool-end',
      id: 'one',
      name: 'search_rae',
      outcome: 'ok',
      output: { outcome: 'not_found' }
    })
    run.at(20, { type: 'round-start' })
    run.at(25, { type: 'answer-start' })
    run.at(30, { type: 'round-end', outcome: 'ok', answer: false })
    run.at(35, { type: 'tool-start', id: 'two', name: 'search_web', input: { query: 'w' } })
    run.at(40, {
      type: 'tool-end',
      id: 'two',
      name: 'search_web',
      outcome: 'ok',
      output: { outcome: 'not_found' }
    })
    run.at(45, { type: 'round-start' })
    run.at(50, { type: 'answer-start' })
    run.at(55, { type: 'round-end', outcome: 'ok', answer: true })

    expect(run.published.at(-1)?.steps).toEqual([
      { kind: 'read_card', state: 'ok', durationMs: 10 },
      { kind: 'search_rae', state: 'ok', durationMs: 25, query: 'q', result: 'Sin resultados' },
      { kind: 'search_web', state: 'ok', durationMs: 15, query: 'w', result: 'Sin resultados' },
      { kind: 'write_answer', state: 'ok', durationMs: 5 }
    ])
    expect(totalDuration(run.published)).toBe(55)
  })

  it('withdraws early writing when a retry attempt begins, keeping only the answering attempt', () => {
    const silent = driver()
    silent.at(0, { type: 'round-start' })
    silent.at(20, { type: 'answer-start' })
    silent.at(90, { type: 'round-start' })
    silent.at(100, { type: 'round-end', outcome: 'ok', answer: true })
    expect(silent.published.at(-1)?.steps).toEqual([
      { kind: 'read_card', state: 'ok', durationMs: 90 },
      { kind: 'write_answer', state: 'ok', durationMs: 10 }
    ])

    const streaming = driver()
    streaming.at(0, { type: 'round-start' })
    streaming.at(20, { type: 'answer-start' })
    streaming.at(90, { type: 'round-start' })
    streaming.at(95, { type: 'answer-start' })
    streaming.at(100, { type: 'round-end', outcome: 'ok', answer: true })
    expect(streaming.published.at(-1)?.steps).toEqual([
      { kind: 'read_card', state: 'ok', durationMs: 95 },
      { kind: 'write_answer', state: 'ok', durationMs: 5 }
    ])
  })
})
