import { describe, expect, it } from 'vitest'
import { isLocateFailureMessage } from './backend-messages'

describe('backend messages', () => {
  it('recognizes a locate failure and nothing else', () => {
    expect(isLocateFailureMessage({ type: 'locate-failure', line: { suggestionId: 'a' } })).toBe(true)
    expect(isLocateFailureMessage({ type: 'locate-failure' })).toBe(false)
    expect(isLocateFailureMessage({ type: 'locate-failure', line: null })).toBe(false)
    expect(isLocateFailureMessage({ type: 'other', line: {} })).toBe(false)
    expect(isLocateFailureMessage(null)).toBe(false)
    expect(isLocateFailureMessage('locate-failure')).toBe(false)
  })
})
