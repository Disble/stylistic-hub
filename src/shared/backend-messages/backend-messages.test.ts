import { describe, expect, it } from 'vitest'
import {
  isApplyFailureMessage,
  isLanguageToolWantedMessage,
  isLocalAccessUnavailableMessage
} from './backend-messages'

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

describe('language tool wanted message', () => {
  it('recognizes the request for LanguageTool and nothing else', () => {
    expect(isLanguageToolWantedMessage({ type: 'languagetool-wanted' })).toBe(true)
    expect(isLanguageToolWantedMessage({ type: 'apply-failure', line: {} })).toBe(false)
    expect(isLanguageToolWantedMessage({ type: 'other' })).toBe(false)
    expect(isLanguageToolWantedMessage({})).toBe(false)
    expect(isLanguageToolWantedMessage(null)).toBe(false)
    expect(isLanguageToolWantedMessage('languagetool-wanted')).toBe(false)
  })
})

describe('local access unavailable message', () => {
  const report = { type: 'local-access-unavailable', address: '127.0.0.1', port: 1, message: 'in use' }

  it('recognizes the report of an address that could not be listened on and nothing else', () => {
    expect(isLocalAccessUnavailableMessage(report)).toBe(true)
    expect(isLocalAccessUnavailableMessage({ ...report, code: 'EADDRINUSE' })).toBe(true)
    expect(isLocalAccessUnavailableMessage({ ...report, address: 1 })).toBe(false)
    expect(isLocalAccessUnavailableMessage({ ...report, port: '1' })).toBe(false)
    expect(isLocalAccessUnavailableMessage({ ...report, message: undefined })).toBe(false)
    expect(isLocalAccessUnavailableMessage({ ...report, type: 'apply-failure' })).toBe(false)
    expect(isLocalAccessUnavailableMessage(null)).toBe(false)
    expect(isLocalAccessUnavailableMessage('local-access-unavailable')).toBe(false)
  })
})
