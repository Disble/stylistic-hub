import { describe, expect, it } from 'vitest'
import { requestItems } from './preview.explore.helpers'

describe('the Explore preview data', () => {
  it('gives the first model call the figures the mockup writes, in the fields they belong to', () => {
    expect(requestItems(1)[0]).toMatchObject({
      documentKey: '7f3a',
      documentTitle: 'Chapter 3 draft',
      part: 3,
      step: 'correction',
      preview: 'Habían muchas razones para quedarse, pero ninguna le parecía suficiente. Comenzó a…',
      durationMs: 72_000,
      tokens: 41_800,
      cost: 0.19,
      suggestions: 14,
      rejected: 6
    })
  })
})
