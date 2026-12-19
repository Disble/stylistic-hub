// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { EMPTY_AUTHOR } from '../../fake-hub'
import { recordHub } from '../../metrics/metrics-view/metrics-view.fixtures'
import { periodRange } from '../../metrics/period'
import { ProgressScreen } from './ProgressScreen'

beforeAll(() => {
  // happy-dom cancels Web Animations on unmount and reports it; Fluent skips motion without `animate`.
  Object.defineProperty(Element.prototype, 'animate', { value: undefined, configurable: true })
})
beforeEach(() => vi.useFakeTimers({ toFake: ['Date'], now: NOW }))
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

/** The clock the tests read: 18 December 2026, 15:30 UTC. */
const NOW = new Date('2026-12-18T15:30:00Z')

/** The author charts of a record with one week and one category. */
const AUTHOR = {
  ...EMPTY_AUTHOR,
  weeks: [{ week: '2026-12-14', accepted: 3, rejected: 1, notReviewed: 2 }],
  categories: [{ category: 'estilo', suggestions: 6, accepted: 3, rejected: 1, notReviewed: 2 }],
  headline: { acceptedShare: 0.75, suggestionsPerThousandWords: null }
}

describe('ProgressScreen', () => {
  it('shows the three author charts, read for the period and the document of its header', async () => {
    const author = vi.fn(async () => AUTHOR)
    recordHub({ author })
    render(<ProgressScreen onOpenMetrics={vi.fn()} />)

    expect(await screen.findByRole('heading', { level: 1, name: 'Progress' })).toBeTruthy()
    for (const name of ['Accepted per week', 'Suggestions per 1,000 words', 'By category'])
      expect(await screen.findByRole('heading', { level: 2, name })).toBeTruthy()
    expect(author).toHaveBeenCalledWith(expect.objectContaining(periodRange('30 days', NOW)))

    fireEvent.click(screen.getByRole('button', { name: '7 days' }))
    await waitFor(() =>
      expect(author).toHaveBeenLastCalledWith(expect.objectContaining(periodRange('7 days', NOW)))
    )
    fireEvent.click(screen.getByRole('combobox', { name: 'Document' }))
    fireEvent.click(await screen.findByRole('option', { name: 'Document c21e44b8' }))
    await waitFor(() =>
      expect(author).toHaveBeenLastCalledWith(expect.objectContaining({ documentKey: 'c21e44b8aa' }))
    )
  })

  it('links to Metrics for what it cost', async () => {
    recordHub({ author: async () => AUTHOR })
    const onOpenMetrics = vi.fn()
    render(<ProgressScreen onOpenMetrics={onOpenMetrics} />)

    fireEvent.click(
      await screen.findByRole('button', { name: 'What it cost, and every model call, is in Metrics' })
    )

    expect(onOpenMetrics).toHaveBeenCalledTimes(1)
  })

  it('shows why it failed when the record cannot be read', async () => {
    recordHub({
      author: async () => {
        throw new Error('The record could not be read.')
      }
    })
    render(<ProgressScreen onOpenMetrics={vi.fn()} />)

    expect(await screen.findByText(/could not be read/)).toBeTruthy()
  })
})
