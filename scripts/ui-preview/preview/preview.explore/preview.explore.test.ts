import { describe, expect, it } from 'vitest'
import { explorePreview } from './preview.explore'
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

  it('keeps one analysis per document, and what they made, for analysis=latest', async () => {
    const hub = explorePreview(async () => ({}) as never)

    const analyses = await hub.analyses({ analysis: 'latest' })
    const requests = await hub.requests({ analysis: 'latest' })
    const suggestions = await hub.suggestions({ analysis: 'latest' })
    const totals = await hub.totals({ analysis: 'latest' })

    expect(analyses.items.map((item) => item.documentKey).sort()).toEqual(['7f3a', 'c21e'])
    expect(analyses.total).toBe(2)
    expect(requests.items.every((item) => analyses.items.some((a) => a.analysisId === item.analysisId))).toBe(
      true
    )
    expect(suggestions.total).toBe(2)
    expect(totals.analyses).toBe(2)
  })
})
