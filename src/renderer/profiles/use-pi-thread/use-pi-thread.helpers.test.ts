import { describe, expect, it } from 'vitest'
import { NEW_THREAD } from './use-pi-thread.constants'
import { earlier, requestText, withProgress, withStagesEnded } from './use-pi-thread.helpers'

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
