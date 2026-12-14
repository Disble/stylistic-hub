import { describe, expect, it } from 'vitest'
import type { PipelineStep, RunningAnalysis } from '../../../shared/bridge'
import { liveState, sectionOf } from './live-state.helpers'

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

/** A running analysis with the given chunk states. */
function running(statuses: string[], progress: RunningAnalysis['progress'] = null): RunningAnalysis {
  return { id: 'x', documentTitle: 'Chapter 3', chunks: statuses.map((status) => ({ status })), progress }
}

describe('sectionOf', () => {
  it('starts at the first section when none is done', () => {
    expect(sectionOf(running(['running', 'queued', 'queued']).chunks)).toEqual({ k: 1, n: 3 })
  })

  it('counts every chunk no longer queued or running as done', () => {
    const chunks = running(['completed', 'failed', 'canceled', 'running', 'queued']).chunks

    expect(sectionOf(chunks)).toEqual({ k: 4, n: 5 })
  })

  it('never goes past the last section', () => {
    expect(sectionOf(running(['completed', 'completed']).chunks)).toEqual({ k: 2, n: 2 })
  })
})

describe('liveState', () => {
  it('marks the steps before the working one done, the working one, and the rest by group', () => {
    const state = liveState(STEPS, running(['completed', 'running'], { pass: 'c', section: 'writing' }))

    expect(state.workingId).toBe('c')
    expect(state.badges).toEqual({ a: 'Done', b: 'Done', c: 'Working', d: 'Next', 'z-last': 'Later' })
  })

  it('has the first analysis step working while there is no progress', () => {
    const state = liveState(STEPS, running(['running']))

    expect(state.workingId).toBe('b')
    expect(state.badges).toEqual({ a: 'Done', b: 'Working', d: 'Next', 'z-last': 'Later' })
  })

  it('gives the analysis steps no badge when progress names none of them', () => {
    const state = liveState(STEPS, running(['running'], { pass: 'gone', section: 'reading' }))

    expect(state.workingId).toBeUndefined()
    expect(state.badges).toEqual({ a: 'Done', d: 'Next', 'z-last': 'Later' })
  })

  it('carries the title and the section', () => {
    const state = liveState(STEPS, running(['completed', 'running']))

    expect(state).toMatchObject({ title: 'Chapter 3', section: { k: 2, n: 2 } })
  })
})
