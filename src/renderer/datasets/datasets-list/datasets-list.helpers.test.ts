import { describe, expect, it } from 'vitest'
import type { ObservabilityAnalysisItem } from '../../../shared/bridge'
import { recordedDetail } from '../recorded-parts/recorded-parts.fixtures'
import { rowsOf, summaryLine } from './datasets-list.helpers'

/** An analysis of the list with `rest` set over a finished one of two parts. */
function item(rest: Partial<ObservabilityAnalysisItem> = {}): ObservabilityAnalysisItem {
  return {
    analysisId: 'an-1',
    startedAt: '2026-12-17T19:05:00.000Z',
    status: 'completed',
    documentKey: 'doc-1',
    documentTitle: 'Chapter notes',
    parts: 2,
    requests: 2,
    durationMs: 1000,
    tokens: 0,
    cost: 0,
    suggestions: 3,
    accepted: 1,
    rejected: 1,
    ...rest
  }
}

/** What the status cell of the only row of an analysis says: its text and its notes. */
function statusOf(entry: Parameters<typeof rowsOf>[0]['items'][number]) {
  const cell = rowsOf({ total: 1, items: [entry] }, () => undefined)[0]!.cells[5]!
  return typeof cell === 'object' && cell.kind === 'status' ? [cell.text, cell.notes ?? []] : undefined
}

describe('rowsOf', () => {
  it('opens an analysis whose parts are all recorded with every step a replay reads', () => {
    expect(statusOf({ item: item(), detail: recordedDetail() })).toEqual(['All 4 steps', []])
  })

  it('says some parts were not recorded when the record holds fewer parts than the analysis had', () => {
    expect(statusOf({ item: item({ parts: 3 }), detail: recordedDetail() })).toEqual([
      'Not usable',
      ['Some parts were not recorded.']
    ])
  })

  it('names the one step a part lacks, and where an analysis that failed stopped', () => {
    const detail = recordedDetail()
    detail.spans = detail.spans.filter((span) => !(span.part === 1 && span.step === 'save'))

    expect(statusOf({ item: item({ status: 'failed' }), detail })).toEqual([
      'Not usable',
      ['Save was not recorded.', 'The analysis failed at part 2.']
    ])
  })

  it('names three missing steps with commas, and says nothing of a failure that did not happen', () => {
    const detail = recordedDetail()
    detail.spans = detail.spans.filter((span) => span.step === 'load-profile')

    expect(statusOf({ item: item({ status: 'partial' }), detail })).toEqual([
      'Not usable',
      ['Quick checks, Correction and Save were not recorded.']
    ])
  })

  it('gives the label of an analysis kept from before the record, and no way to open it', () => {
    const [row] = rowsOf(
      { total: 1, items: [{ item: item({ startedAt: null }), detail: undefined }] },
      () => undefined
    )

    expect(row!.cells[1]).toEqual({ kind: 'muted', text: 'Before the record' })
    expect(row!.cells[6]).toEqual({ kind: 'muted', text: 'Cannot be opened' })
  })
})

describe('summaryLine', () => {
  it('says analysis for one and how many of a longer record the page holds', () => {
    const entry = { item: item(), detail: recordedDetail() }

    expect(summaryLine({ total: 1, items: [entry] })).toBe('1 recorded analysis · 1 can be opened')
    expect(summaryLine({ total: 9, items: [entry] })).toBe('1 of 9 recorded analyses · 1 can be opened')
  })
})
