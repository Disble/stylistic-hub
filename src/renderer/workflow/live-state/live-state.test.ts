import { describe, expect, it } from 'vitest'
import type { PipelineStep, RunningAnalysis } from '../../../shared/bridge'
import { liveState } from './live-state.helpers'

/** A step with only what the live state reads. */
function step(id: string, group: string, order: number): PipelineStep {
  return {
    id,
    group,
    order,
    fixed: false,
    usesModel: false,
    title: id,
    summary: id,
    description: id,
    available: true,
    options: []
  }
}

/** A pipeline whose step ids say nothing about their groups, out of order. */
const STEPS = [
  step('z-last', 'learning', 60),
  step('b', 'analysis', 30),
  step('a', 'input', 10),
  step('c', 'analysis', 40),
  step('d', 'output', 50),
  step('e', 'on-request', 80),
  step('f', 'long-term-memory', 90)
]

/** A running analysis at the given progress. */
function running(progress: RunningAnalysis['progress'] = null): RunningAnalysis {
  return { id: 'x', documentTitle: 'Chapter 3', progress }
}

describe('liveState', () => {
  it('marks the steps before the working one done, the working one, and the rest by group', () => {
    const state = liveState(STEPS, running({ pass: 'c', section: 'writing' }))

    expect(state.workingId).toBe('c')
    expect(state.badges).toEqual({ a: 'Done', b: 'Done', c: 'Working', d: 'Next', 'z-last': 'Later' })
  })

  it('has the first analysis step working while there is no progress', () => {
    const state = liveState(STEPS, running())

    expect(state.workingId).toBe('b')
    expect(state.badges).toEqual({ a: 'Done', b: 'Working', d: 'Next', 'z-last': 'Later' })
  })

  it('gives the analysis steps no badge when progress names none of them', () => {
    const state = liveState(STEPS, running({ pass: 'gone', section: 'reading' }))

    expect(state.workingId).toBeUndefined()
    expect(state.badges).toEqual({ a: 'Done', d: 'Next', 'z-last': 'Later' })
  })

  it('carries the title, and no section', () => {
    const state = liveState(STEPS, running())

    expect(state.title).toBe('Chapter 3')
    expect(state).not.toHaveProperty('section')
  })
})
