import { describe, expect, it } from 'vitest'
import { clockTime } from './agent-connection.helpers'

describe('clockTime', () => {
  it('writes the hour and the minute of this computer with leading zeros', () => {
    expect(clockTime(new Date(2026, 11, 19, 9, 5).toISOString())).toBe('09:05')
    expect(clockTime(new Date(2026, 11, 19, 23, 59, 40).toISOString())).toBe('23:59')
    expect(clockTime(new Date(2026, 11, 19, 0, 0).toISOString())).toBe('00:00')
  })
})
