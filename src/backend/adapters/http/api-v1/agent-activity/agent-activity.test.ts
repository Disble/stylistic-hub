import { describe, expect, it } from 'vitest'
import { createAgentActivity } from './agent-activity'

describe('createAgentActivity', () => {
  it('has seen no request until one is recorded', () => {
    expect(createAgentActivity().lastRequestAt()).toBeNull()
  })

  it('remembers the instant of the latest request as an ISO time, and only that one', () => {
    const times = [new Date('2026-12-19T10:05:00.000Z'), new Date('2026-12-19T10:09:30.000Z')]
    const activity = createAgentActivity(() => times.shift()!)

    activity.record()
    expect(activity.lastRequestAt()).toBe('2026-12-19T10:05:00.000Z')
    activity.record()
    expect(activity.lastRequestAt()).toBe('2026-12-19T10:09:30.000Z')
  })
})
