import { describe, expect, it } from 'vitest'
import { NEW_THREAD } from './use-pi-thread.constants'
import { earlier, requestText } from './use-pi-thread.helpers'

describe('requestText', () => {
  it('sends the message alone when nothing is quoted', () => {
    expect(requestText('Hola', undefined)).toBe('Hola')
  })

  it('puts the quoted part of the profile on the first line, above the message', () => {
    expect(requestText('¿Por qué?', 'poner su punto')).toBe(
      'About this part of the profile: «poner su punto»\n\n¿Por qué?'
    )
  })
})

describe('earlier', () => {
  it('turns a proposal into one that was replaced, and leaves every other exchange as it was', () => {
    expect(earlier({ ...NEW_THREAD, status: 'proposal' }).status).toBe('replaced')
    expect(earlier({ ...NEW_THREAD, status: 'error' }).status).toBe('error')
  })
})
