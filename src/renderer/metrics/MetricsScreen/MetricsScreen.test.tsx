// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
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
    render(<MetricsScreen />)
    await screen.findByRole('heading', { level: 2, name: 'Tokens per day' })

    fireEvent.click(await screen.findByRole('button', { name: 'Correction' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Explore' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Model calls', pressed: true })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Remove filter Period is Last 30 days' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Remove filter Step is Correction' })).toBeTruthy()
    expect(reads.breakdown).toHaveBeenCalled()
  })

  it('goes back to the metrics when the author follows the Metrics link of the breadcrumb', async () => {
    recordHub()
    render(<MetricsScreen />)
    await screen.findByRole('heading', { level: 2, name: 'Tokens per day' })
    fireEvent.click(await screen.findByRole('button', { name: 'Correction' }))
    await screen.findByRole('heading', { level: 1, name: 'Explore' })

    fireEvent.click(screen.getByRole('button', { name: 'Metrics' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Metrics' })).toBeTruthy()
    expect(screen.queryByRole('heading', { level: 1, name: 'Explore' })).toBeNull()
  })

  it('stays in Explore when the author opens an analysis, whose view is not built yet', async () => {
    recordHub({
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
        total: 1
      })
    })
    render(<MetricsScreen />)
    await screen.findByRole('heading', { level: 2, name: 'Tokens per day' })
    fireEvent.click(await screen.findByRole('button', { name: 'Correction' }))

    fireEvent.click(await screen.findByRole('button', { name: 'Dec 17, 19:09' }))

    expect(screen.getByRole('heading', { level: 1, name: 'Explore' })).toBeTruthy()
  })
})
