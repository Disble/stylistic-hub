// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { recordedDetail } from '../../datasets/recorded-parts/recorded-parts.fixtures'
import { analysisDetail } from '../analysis-view/analysis-view.fixtures'
import { recordHub } from '../metrics-view/metrics-view.fixtures'
import { MetricsScreen } from './MetricsScreen'

beforeAll(() => {
  // happy-dom cancels Web Animations on unmount and reports it; Fluent skips motion without `animate`.
  Object.defineProperty(Element.prototype, 'animate', { value: undefined, configurable: true })
})
beforeEach(() => vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-18T15:30:00Z') }))
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('the way into Explore and back', () => {
  it('opens Explore on the period and the row of the breakdown the author opened', async () => {
    const reads = recordHub()
    render(<MetricsScreen onOpenProgress={vi.fn()} />)
    await screen.findByRole('heading', { level: 2, name: 'Tokens per day' })

    fireEvent.click(await screen.findByRole('tab', { name: 'Step' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Correction' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Explore' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Model calls', pressed: true })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Remove filter Period is Last 30 days' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Remove filter Step is Correction' })).toBeTruthy()
    expect(reads.breakdown).toHaveBeenCalled()
  })

  it('opens Explore on the list of a card, with the period of the header', async () => {
    recordHub()
    render(<MetricsScreen onOpenProgress={vi.fn()} />)
    await screen.findByRole('heading', { level: 2, name: 'Tokens per day' })

    fireEvent.click(screen.getByRole('button', { name: 'Explore suggestions' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Explore' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Suggestions', pressed: true })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Remove filter Period is Last 30 days' })).toBeTruthy()
  })

  it('goes back to the metrics when the author follows the Metrics link of the breadcrumb', async () => {
    recordHub()
    render(<MetricsScreen onOpenProgress={vi.fn()} />)
    await screen.findByRole('heading', { level: 2, name: 'Tokens per day' })
    fireEvent.click(await screen.findByRole('tab', { name: 'Step' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Correction' }))
    await screen.findByRole('heading', { level: 1, name: 'Explore' })

    fireEvent.click(screen.getByRole('button', { name: 'Metrics' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Metrics' })).toBeTruthy()
    expect(screen.queryByRole('heading', { level: 1, name: 'Explore' })).toBeNull()
  })

  /** Opens the analysis of the only model call of an invented record, from Explore on the Correction step. */
  async function openAnalysis(detail = analysisDetail()) {
    recordHub({
      analysis: async () => detail,
      requests: async () => ({
        items: [
          {
            id: 'rq-1',
            analysisId: 'an-1',
            startedAt: new Date(2026, 11, 17, 19, 9).toISOString(),
            documentKey: '7f3a91c2d0',
            documentTitle: 'Chapter notes',
            step: 'correction',
            part: 3,
            model: 'claude-sonnet-5-5',
            promptVersion: 'a41c9e2',
            preview: 'Texto recibido.',
            durationMs: 72_000,
            tokens: 41_800,
            cost: 0.19,
            suggestions: 14,
            rejected: 6
          }
        ],
        total: 1,
        cost: 0.19,
        tokens: 41_800,
        suggestions: 14,
        rejected: 6
      })
    })
    render(<MetricsScreen onOpenProgress={vi.fn()} />)
    await screen.findByRole('heading', { level: 2, name: 'Tokens per day' })
    fireEvent.click(await screen.findByRole('tab', { name: 'Step' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Correction' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Dec 17, 19:09' }))
    await screen.findByRole('region', { name: 'Steps' })
  }

  it('opens the analysis the author chose, titled by the time it was opened from', async () => {
    await openAnalysis()

    expect(screen.getByRole('heading', { level: 1, name: 'Analysis of Dec 17, 19:09' })).toBeTruthy()
    expect(screen.queryByRole('heading', { level: 1, name: 'Explore' })).toBeNull()
  })

  it('comes back to Explore with its filters and list as the author left them', async () => {
    await openAnalysis()

    fireEvent.click(screen.getByRole('button', { name: 'Explore' }))

    expect(screen.getByRole('heading', { level: 1, name: 'Explore' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Model calls', pressed: true })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Remove filter Step is Correction' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Dec 17, 19:09' })).toBeTruthy()
    expect(screen.queryByRole('heading', { level: 1, name: /^Analysis of/ })).toBeNull()
  })

  it('goes back to the metrics from the analysis', async () => {
    await openAnalysis()

    fireEvent.click(screen.getByRole('button', { name: 'Metrics' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Metrics' })).toBeTruthy()
    expect(screen.queryByRole('heading', { level: 1, name: /^Analysis of/ })).toBeNull()
  })

  it('offers Text beside Steps, opens on Steps, and shows the recorded parts and decisions with no Results tab', async () => {
    await openAnalysis(recordedDetail())

    expect(screen.getByRole('tab', { name: 'Steps' }).getAttribute('aria-selected')).toBe('true')
    expect(screen.queryByRole('tab', { name: /Results/ })).toBeNull()
    fireEvent.click(screen.getByRole('tab', { name: 'Text' }))

    const first = within(await screen.findByRole('region', { name: 'Text of part 1' }))
    expect(first.getByText(/The rain began before dawn/)).toBeTruthy()
    expect(first.getByText(/she reached the door/)).toBeTruthy()
    expect(first.getByText('Accepted')).toBeTruthy()
    expect(first.getByText('Rejected')).toBeTruthy()
    expect(screen.getByRole('button', { name: /^Part 1/ }).getAttribute('aria-pressed')).toBe('true')

    fireEvent.click(screen.getByRole('button', { name: /^Part 2/ }))
    const secondRegion = screen.getByRole('region', { name: 'Text of part 2' })
    const second = within(secondRegion)
    expect(secondRegion.textContent).toContain('A short')
    expect(secondRegion.textContent).toContain('second part.')
    expect(second.getByText('Undecided')).toBeTruthy()
    expect(second.queryByText('Accepted')).toBeNull()
    expect(second.queryByText('Rejected')).toBeNull()
    expect(screen.getByRole('button', { name: /^Part 2/ }).getAttribute('aria-pressed')).toBe('true')
  })

  it('keeps the step picked in Steps after visiting Text', async () => {
    await openAnalysis()
    fireEvent.click(screen.getByRole('button', { name: /^Correction/ }))
    const heading = () =>
      within(screen.getByRole('region', { name: 'Selected step' })).getByRole('heading', { level: 2 })
        .textContent
    expect(heading()).toBe('Correction')

    fireEvent.click(screen.getByRole('tab', { name: 'Text' }))
    await screen.findByRole('region', { name: 'Text of part 1' })
    fireEvent.click(screen.getByRole('tab', { name: 'Steps' }))

    expect(heading()).toBe('Correction')
  })
})
