import { describe, expect, it } from 'vitest'
import { createInquiryStepBuilder, inquiryStepsOf } from './index'

describe('createInquiryStepBuilder, question end', () => {
  it('closes whatever is still open when the question ends', () => {
    let now = 0
    const builder = createInquiryStepBuilder(undefined, () => now)
    builder.handle({ type: 'round-start' })
    now = 5
    builder.handle({ type: 'tool-start', id: 't', name: 'search_web', input: { query: 'q' } })
    now = 10
    builder.handle({
      type: 'tool-end',
      id: 't',
      name: 'search_web',
      outcome: 'ok',
      output: { outcome: 'found', results: [{}] }
    })
    now = 15
    builder.handle({ type: 'round-start' })
    now = 20
    builder.finish()

    expect(inquiryStepsOf(builder.state(), 30)).toEqual([
      { kind: 'read_card', state: 'ok', durationMs: 5 },
      { kind: 'search_web', state: 'ok', durationMs: 15, query: 'q', result: '1 resultado' }
    ])

    let writingNow = 0
    const writing = createInquiryStepBuilder(undefined, () => writingNow)
    writing.handle({ type: 'round-start' })
    writingNow = 4
    writing.handle({ type: 'answer-start' })
    writing.finish()
    expect(inquiryStepsOf(writing.state(), 10).some((step) => step.state === 'running')).toBe(false)
  })

  it('never leaves a running step after random valid event sequences end', () => {
    let seed = 123456789
    const next = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0
      return seed / 2 ** 32
    }
    const toolNames = ['search_rae', 'read_rae_entry', 'search_web'] as const
    for (let runIndex = 0; runIndex < 80; runIndex += 1) {
      let now = 0
      const builder = createInquiryStepBuilder(undefined, () => now)
      const tick = () => {
        now += 1 + Math.floor(next() * 20)
        return now
      }
      const totalRounds = 1 + Math.floor(next() * 4)
      for (let roundIndex = 0; roundIndex < totalRounds; roundIndex += 1) {
        builder.handle({ type: 'round-start' })
        if (next() < 0.35) {
          tick()
          builder.handle({ type: 'answer-start' })
        }
        const final = roundIndex === totalRounds - 1 || next() < 0.3
        tick()
        if (final) {
          builder.handle({ type: 'round-end', outcome: 'ok', answer: true })
          break
        }
        builder.handle({ type: 'round-end', outcome: 'ok', answer: false })
        const tools = 1 + Math.floor(next() * 2)
        for (let toolIndex = 0; toolIndex < tools; toolIndex += 1) {
          const id = `${runIndex}-${roundIndex}-${toolIndex}`
          const name = toolNames[Math.floor(next() * toolNames.length)] as (typeof toolNames)[number]
          tick()
          builder.handle({ type: 'tool-start', id, name, input: { query: 'q' } })
          if (next() < 0.8) {
            tick()
            const outcome = next() < 0.2 ? 'error' : 'ok'
            builder.handle({
              type: 'tool-end',
              id,
              name,
              outcome,
              ...(outcome === 'ok' ? { output: { outcome: 'not_found' } } : {})
            })
          }
        }
      }
      tick()
      builder.finish()
      const steps = inquiryStepsOf(builder.state(), now)
      expect(steps.some((step) => step.state === 'running')).toBe(false)
      expect(steps.every((step) => Number.isFinite(step.durationMs) && step.durationMs >= 0)).toBe(true)
      expect(steps.filter((step) => step.kind === 'write_answer').length).toBeLessThanOrEqual(1)
    }
  })
})
