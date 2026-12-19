// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { EMPTY_AUTHOR } from '../../fake-hub'
import { recordHub } from './metrics-view.fixtures'
import { MetricsView } from './MetricsView'

beforeAll(() => {
  // happy-dom cancels Web Animations on unmount and reports it; Fluent skips motion without `animate`.
  Object.defineProperty(Element.prototype, 'animate', { value: undefined, configurable: true })
})
afterEach(cleanup)

/** The author charts of a record with one week and one category. */
const AUTHOR = {
  ...EMPTY_AUTHOR,
  weeks: [{ week: '2026-12-14', accepted: 3, rejected: 1, notReviewed: 2 }],
  categories: [{ category: 'estilo', suggestions: 6, accepted: 3, rejected: 1, notReviewed: 2 }],
  headline: { acceptedShare: 0.75, suggestionsPerThousandWords: null }
}

describe('the author charts of the Metrics view', () => {
  it('sit above the tokens chart and read the period and the document of the header', async () => {
    const author = vi.fn(async () => AUTHOR)
    recordHub({ author })
    render(<MetricsView onOpenExplore={vi.fn()} />)

    const week = await screen.findByRole('heading', { level: 2, name: 'Accepted per week' })
    const tokens = screen.getByRole('heading', { level: 2, name: 'Tokens per day' })
    expect(week.compareDocumentPosition(tokens) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(author).toHaveBeenCalledWith(
      expect.objectContaining({ from: expect.any(String), to: expect.any(String) })
    )

    fireEvent.click(screen.getByRole('combobox', { name: 'Document' }))
    fireEvent.click(screen.getByRole('option', { name: 'Document c21e44b8' }))
    await waitFor(() =>
      expect(author).toHaveBeenLastCalledWith(expect.objectContaining({ documentKey: 'c21e44b8aa' }))
    )
  })

  it('show why the screen failed when the author read does', async () => {
    recordHub({
      author: async () => {
        throw new Error('The record could not be read.')
      }
    })
    render(<MetricsView onOpenExplore={vi.fn()} />)

    expect(await screen.findByText(/could not be read/)).toBeTruthy()
  })
})
