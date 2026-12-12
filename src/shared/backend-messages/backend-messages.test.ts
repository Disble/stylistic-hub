import { describe, expect, it } from 'vitest'
import { isApplyFailureMessage } from './backend-messages'

describe('backend messages', () => {
  it('recognizes an apply failure and nothing else', () => {
    expect(isApplyFailureMessage({ type: 'apply-failure', line: { suggestionId: 'a' } })).toBe(true)
    expect(isApplyFailureMessage({ type: 'apply-failure' })).toBe(false)
    expect(isApplyFailureMessage({ type: 'apply-failure', line: null })).toBe(false)
    expect(isApplyFailureMessage({ type: 'other', line: {} })).toBe(false)
    expect(isApplyFailureMessage(null)).toBe(false)
    expect(isApplyFailureMessage('apply-failure')).toBe(false)
  })
})
