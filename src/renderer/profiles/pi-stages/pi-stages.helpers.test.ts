import { describe, expect, it } from 'vitest'
import { doneLabel, formatDuration, liveLabel } from './pi-stages.helpers'

describe('formatDuration', () => {
  it.each([
    [0, '0.0 s'],
    [400, '0.4 s'],
    [3250, '3.2 s'],
    [9990, '9.9 s'],
    [12_000, '12 s'],
    [59_900, '59 s'],
    [65_000, '1 min 5 s']
  ])('says %i ms as %s', (ms, text) => {
    expect(formatDuration(ms)).toBe(text)
  })
})

describe('labels', () => {
  it('reads a live stage as what Pi is doing and a finished one as what it did, with how long', () => {
    expect(liveLabel('writing')).toBe('Writing the changes…')
    expect(doneLabel('thinking', 12_000)).toBe('Thought for 12 s')
    expect(doneLabel('reading', 400)).toBe('Read the profile · 0.4 s')
  })
})
