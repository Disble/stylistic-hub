import { describe, expect, it } from 'vitest'
import { NEW_THREAD } from './use-pi-thread.constants'
import { earlier, requestText, withEarlier, withProgress, withStagesEnded } from './use-pi-thread.helpers'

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

describe('withEarlier', () => {
  /** An answered exchange. */
  const past = { ...NEW_THREAD, status: 'unchanged' as const, request: 'Antes', summary: 'Respuesta.' }

  it('sends the request alone when nothing was answered before it', () => {
    expect(withEarlier('Hola', [])).toBe('Hola')
    expect(withEarlier('Hola', [{ ...past, status: 'error' }])).toBe('Hola')
  })

  it('lists the earlier exchanges, oldest first, above the request and apart from it', () => {
    const replaced = {
      ...past,
      status: 'replaced' as const,
      request: 'Luego',
      quote: 'una regla',
      summary: ''
    }

    const text = withEarlier('Ahora', [past, replaced])

    expect(text).toMatch(/^Earlier messages of this conversation, oldest first\./)
    expect(text).toContain(
      'User: Antes\nPi (changed nothing): Respuesta.\n\n' +
        'User, about «una regla»: Luego\nPi (proposed a change, followed up below)\n\n' +
        'The current request, the only one to carry out:\nAhora'
    )
  })

  it('sends neither the pictures nor a long quote of an earlier exchange', () => {
    const images = [{ id: 'i', name: 'cat.png', mimeType: 'image/png' as const, data: 'BASE64' }]
    const text = withEarlier('Ahora', [{ ...past, quote: 'q'.repeat(3000), images }])

    expect(text).not.toContain('BASE64')
    expect(text).not.toContain('q'.repeat(301))
    expect(text).toContain('Respuesta.')
  })

  it('stays within the 4000 characters the server takes, dropping the oldest first', () => {
    const many = Array.from({ length: 30 }, (_, i) => ({
      ...past,
      request: `m${i}.`,
      summary: 'r'.repeat(300)
    }))

    const text = withEarlier('Ahora', many)

    expect(text.length).toBeLessThanOrEqual(4000)
    expect(text).toContain('m29.')
    expect(text).not.toContain('m0.')
    expect(text.endsWith('\nAhora')).toBe(true)
  })

  it('shortens the last exchange when it does not fit whole, keeping both sides and whole emoji', () => {
    const long = { ...past, request: `P${'🔴'.repeat(3000)}`, summary: `R${'🟡'.repeat(3000)}` }

    const text = withEarlier('Ahora', [long])

    expect(text.length).toBeLessThanOrEqual(4000)
    expect(text).toContain('User: P🔴')
    expect(text).toContain('Pi (changed nothing): R🟡')
    // It throws on half an emoji.
    expect(() => encodeURIComponent(text)).not.toThrow()
  })

  it('never cuts the current request to make room', () => {
    const request = 'a'.repeat(3990)
    expect(withEarlier(request, [past])).toBe(request)
  })
})

describe('withProgress', () => {
  const reading = { ...NEW_THREAD, stages: [{ stage: 'reading' as const, startedAt: 1000 }] }

  it('ends the stage Pi was in when it enters the next one, at that moment', () => {
    const next = withProgress(reading, { type: 'stage', stage: 'waiting' }, 1400)

    expect(next.stages).toEqual([
      { stage: 'reading', startedAt: 1000, endedAt: 1400 },
      { stage: 'waiting', startedAt: 1400 }
    ])
  })

  it('changes nothing when the stage Pi is in is reported again', () => {
    expect(withProgress(reading, { type: 'stage', stage: 'reading' }, 1400)).toBe(reading)
  })

  it('collects what the model thought, in order, without touching the stages', () => {
    const once = withProgress(reading, { type: 'thinking', text: 'Voseo: ' }, 1200)
    const twice = withProgress(once, { type: 'thinking', text: 'vos tenés.' }, 1300)

    expect(twice.thinking).toBe('Voseo: vos tenés.')
    expect(twice.stages).toEqual(reading.stages)
  })
})

describe('withStagesEnded', () => {
  it('ends the stage Pi was in and leaves the finished ones alone', () => {
    const thread = {
      ...NEW_THREAD,
      stages: [
        { stage: 'reading' as const, startedAt: 1000, endedAt: 1400 },
        { stage: 'writing' as const, startedAt: 1400 }
      ]
    }

    expect(withStagesEnded(thread, 2000).stages).toEqual([
      { stage: 'reading', startedAt: 1000, endedAt: 1400 },
      { stage: 'writing', startedAt: 1400, endedAt: 2000 }
    ])
  })
})
