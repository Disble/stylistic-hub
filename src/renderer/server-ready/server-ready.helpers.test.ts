import { describe, expect, it } from 'vitest'
import { isUnreachable } from './server-ready.helpers'

describe('isUnreachable', () => {
  it('recognises the two sentences the main process uses when the server gives no answer', () => {
    expect(isUnreachable(new Error('The hub server could not be reached (ECONNREFUSED).'))).toBe(true)
    expect(isUnreachable(new Error('The hub server did not answer in time.'))).toBe(true)
    expect(isUnreachable('The hub server could not be reached (timeout).')).toBe(true)
  })

  it('does not take a failure the server answered with for an unreachable server', () => {
    expect(isUnreachable(new Error('The hub server answered 500.'))).toBe(false)
    expect(isUnreachable('boom')).toBe(false)
  })
})
