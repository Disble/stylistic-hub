// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import { EMPTY_AUTHOR } from '../../fake-hub'
import { AuthorCharts } from './AuthorCharts'

beforeAll(() => {
  // happy-dom cancels Web Animations on unmount and reports it; Fluent skips motion without `animate`.
  Object.defineProperty(Element.prototype, 'animate', { value: undefined, configurable: true })
})
afterEach(cleanup)

/** Two weeks, two analyses and two categories, with a period before. */
const AUTHOR = {
  weeks: [
    { week: '2026-12-07', accepted: 6, rejected: 2, notReviewed: 2 },
    { week: '2026-12-14', accepted: 3, rejected: 1, notReviewed: 8 }
  ],
  analyses: [
    { analysisId: 'a1', startedAt: '2026-12-08T10:00:00.000Z', words: 500, suggestions: 10 },
    { analysisId: 'a2', startedAt: '2026-12-15T10:00:00.000Z', words: 1000, suggestions: 12 }
  ],
  categories: [
    { category: 'estilo', suggestions: 12, accepted: 6, rejected: 2, notReviewed: 4 },
    { category: 'lexico', suggestions: 4, accepted: 0, rejected: 0, notReviewed: 4 }
  ],
  headline: { acceptedShare: 0.75, suggestionsPerThousandWords: 14.7 },
  previous: { acceptedShare: 0.6, suggestionsPerThousandWords: 20 }
}

describe('AuthorCharts', () => {
  it('titles each chart and says what the period came to and what the one before did', () => {
    render(<AuthorCharts author={AUTHOR} against="30 days before" />)

    expect(screen.getByRole('heading', { level: 2, name: 'Accepted per week' })).toBeTruthy()
    expect(
      screen.getByText('75% of the suggestions you reviewed were accepted · 60% in the 30 days before')
    ).toBeTruthy()
    expect(screen.getByRole('heading', { level: 2, name: 'Suggestions per 1,000 words' })).toBeTruthy()
    expect(screen.getByText('15 in this period · 20 in the 30 days before')).toBeTruthy()
    expect(screen.getByRole('heading', { level: 2, name: 'By category' })).toBeTruthy()
  })

  it('gives each chart a legend and a line that says how to read it', () => {
    render(<AuthorCharts author={AUTHOR} against={undefined} />)

    expect(screen.getAllByText('Accepted').length).toBeGreaterThanOrEqual(2)
    expect(screen.getAllByText('Not reviewed yet').length).toBeGreaterThanOrEqual(2)
    expect(screen.getByText('One analysis')).toBeTruthy()
    expect(screen.getByText(/Each bar is one week of suggestions/)).toBeTruthy()
    expect(screen.getByText(/How many changes an analysis proposed for every 1,000 words/)).toBeTruthy()
  })

  it('lists each category with its suggestions and the shares it was accepted and rejected', () => {
    render(<AuthorCharts author={AUTHOR} against={undefined} />)

    const rows = within(screen.getByRole('table')).getAllByRole('row')
    expect(rows.map((row) => row.textContent)).toEqual([
      'CategorySuggestionsAcceptedRejected',
      'estilo1275%25%',
      'lexico4––'
    ])
    expect(
      screen.getByRole('img', { name: /^estilo: 12 suggestions, 6 accepted, 2 rejected, 4 not reviewed yet/ })
    ).toBeTruthy()
  })

  it('shows the counts of a category in a tooltip when its bar gets the focus', async () => {
    render(<AuthorCharts author={AUTHOR} against={undefined} />)

    fireEvent.focus(screen.getByRole('img', { name: /^lexico/ }))

    expect(await screen.findByRole('tooltip')).toBeTruthy()
    expect((await screen.findAllByText('Rejected')).length).toBeGreaterThanOrEqual(3)
  })

  it('shows the figures of an analysis in a tooltip when its point gets the focus', async () => {
    render(<AuthorCharts author={AUTHOR} against={undefined} />)

    fireEvent.focus(screen.getAllByRole('option', { name: /One analysis, 20/ })[0] as Element)

    expect(await screen.findByText('20.0')).toBeTruthy()
    expect(screen.getByText('500')).toBeTruthy()
  })

  it('names the section of each chart after its title, empty or not', () => {
    const { container, rerender } = render(<AuthorCharts author={AUTHOR} against={undefined} />)
    expect(container.querySelector('section[aria-label="Accepted per week"]')).toBeTruthy()
    expect(container.querySelector('section[aria-label="Suggestions per 1,000 words"]')).toBeTruthy()

    rerender(<AuthorCharts author={EMPTY_AUTHOR} against={undefined} />)
    expect(container.querySelector('section[aria-label="Accepted per week"]')).toBeTruthy()
    expect(container.querySelector('section[aria-label="Suggestions per 1,000 words"]')).toBeTruthy()
  })

  it('says so, in place of each chart, when the period has nothing to draw', () => {
    render(<AuthorCharts author={EMPTY_AUTHOR} against={undefined} />)

    expect(screen.getAllByRole('status').map((status) => status.textContent)).toEqual([
      'No suggestion was made in this period.',
      'No analysis with a text was recorded in this period.',
      'No suggestion was made in this period.'
    ])
    expect(screen.getByText('No suggestion reviewed yet in this period')).toBeTruthy()
    expect(screen.getByText('No analysis with a text yet in this period')).toBeTruthy()
    expect(screen.queryByText(/Each bar is one week/)).toBeNull()
  })
})
