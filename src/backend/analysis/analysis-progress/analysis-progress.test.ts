import { describe, expect, it } from 'vitest'
import type { LlmProgress } from '../../ports/llm'
import { ProgressTracker } from './analysis-progress'
import { sectionOf } from './analysis-progress.helpers'

describe('sectionOf', () => {
  it.each<[LlmProgress, string]>([
    [{ type: 'thinking-start' }, 'reading'],
    [{ type: 'thinking-delta', text: 'hmm' }, 'reading'],
    [{ type: 'writing' }, 'writing'],
    [{ type: 'checking' }, 'checking']
  ])('maps %j to %s', (progress, section) => {
    expect(sectionOf(progress)).toBe(section)
  })
})

describe('ProgressTracker', () => {
  it('has no progress for an analysis nothing runs for', () => {
    expect(new ProgressTracker().of('a1')).toBeNull()
  })

  it('reports the only running part', () => {
    const tracker = new ProgressTracker()
    tracker.set('a1', '0', 0, { pass: 'correction', section: 'writing' })

    expect(tracker.of('a1')).toEqual({ pass: 'correction', section: 'writing' })
  })

  it('reports the latest value of a part, not its history', () => {
    const tracker = new ProgressTracker()
    tracker.set('a1', '0', 0, { pass: 'instructions', section: 'checking' })
    tracker.set('a1', '0', 0, { pass: 'correction', section: 'reading' })

    expect(tracker.of('a1')).toEqual({ pass: 'correction', section: 'reading' })
  })

  it('ranks the Quick checks pass before the passes of the model', () => {
    const tracker = new ProgressTracker()
    tracker.set('a1', '0', 0, { pass: 'instructions', section: 'reading' })
    tracker.set('a1', '0', 1, { pass: 'static-check', section: 'checking' })

    expect(tracker.of('a1')).toEqual({ pass: 'static-check', section: 'checking' })
  })

  it('reports the least advanced part: first by pass, then by section', () => {
    const tracker = new ProgressTracker()
    tracker.set('a1', '0', 0, { pass: 'correction', section: 'reading' })
    tracker.set('a1', '0', 1, { pass: 'instructions', section: 'checking' })
    tracker.set('a1', '1', 0, { pass: 'instructions', section: 'writing' })
    expect(tracker.of('a1')).toEqual({ pass: 'instructions', section: 'writing' })

    tracker.clear('a1', '1', 0)
    expect(tracker.of('a1')).toEqual({ pass: 'instructions', section: 'checking' })

    tracker.clear('a1', '0', 1)
    expect(tracker.of('a1')).toEqual({ pass: 'correction', section: 'reading' })
  })

  it('orders sections reading < writing < checking within a pass', () => {
    const tracker = new ProgressTracker()
    tracker.set('a1', '0', 0, { pass: 'correction', section: 'checking' })
    tracker.set('a1', '0', 1, { pass: 'correction', section: 'writing' })
    expect(tracker.of('a1')).toEqual({ pass: 'correction', section: 'writing' })
  })

  it('goes back to null when the last part is cleared, and ignores a part never set', () => {
    const tracker = new ProgressTracker()
    tracker.set('a1', '0', 0, { pass: 'correction', section: 'writing' })
    tracker.clear('a1', '9', 9)
    tracker.clear('zz', '0', 0)
    expect(tracker.of('a1')).not.toBeNull()

    tracker.clear('a1', '0', 0)
    expect(tracker.of('a1')).toBeNull()
  })

  it('keeps analyses apart and drops a whole analysis at once', () => {
    const tracker = new ProgressTracker()
    tracker.set('a1', '0', 0, { pass: 'correction', section: 'writing' })
    tracker.set('a2', '0', 0, { pass: 'instructions', section: 'reading' })

    tracker.clearAll('a1')

    expect(tracker.of('a1')).toBeNull()
    expect(tracker.of('a2')).toEqual({ pass: 'instructions', section: 'reading' })
  })
})
