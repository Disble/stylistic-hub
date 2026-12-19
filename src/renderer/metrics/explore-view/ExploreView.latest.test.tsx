// @vitest-environment happy-dom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeAll, beforeEach, vi } from 'vitest'
import { describe, expect, it } from 'vitest'
import { NOW, THIRTY_DAYS } from './explore-view.clock.constants'
import { addFilter, open } from './explore-view.harness'

beforeAll(() => {
  // happy-dom cancels Web Animations on unmount and reports it; Fluent skips motion without `animate`.
  Object.defineProperty(Element.prototype, 'animate', { value: undefined, configurable: true })
})
beforeEach(() => vi.useFakeTimers({ toFake: ['Date'], now: NOW }))
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('the Analysis filter', () => {
  it('opens as a chip when the filter it came with asks for the latest analysis', async () => {
    const { hub } = await open({ ...THIRTY_DAYS, analysis: 'latest' })

    expect(hub.analyses).toHaveBeenCalledWith({ ...THIRTY_DAYS, analysis: 'latest', limit: 25, offset: 0 })
    expect(screen.getByRole('button', { name: 'Remove filter Analysis is Latest' })).toBeTruthy()
  })

  it('is added from Add filter and asked of each of the three lists, which keep it', async () => {
    const { hub } = await open()

    await addFilter('Analysis', 'Latest')
    await waitFor(() =>
      expect(hub.analyses).toHaveBeenLastCalledWith({
        ...THIRTY_DAYS,
        analysis: 'latest',
        limit: 25,
        offset: 0
      })
    )
    fireEvent.click(screen.getByRole('button', { name: 'Model calls' }))
    await waitFor(() =>
      expect(hub.requests).toHaveBeenLastCalledWith({
        ...THIRTY_DAYS,
        analysis: 'latest',
        sort: 'started',
        limit: 25,
        offset: 0
      })
    )
    fireEvent.click(screen.getByRole('button', { name: 'Suggestions' }))
    await waitFor(() =>
      expect(hub.suggestions).toHaveBeenLastCalledWith({
        ...THIRTY_DAYS,
        analysis: 'latest',
        limit: 25,
        offset: 0
      })
    )
    expect(screen.getByRole('button', { name: 'Remove filter Analysis is Latest' })).toBeTruthy()
  })

  it('asks the totals of the analyses list for the same filter', async () => {
    const { hub } = await open({ ...THIRTY_DAYS, analysis: 'latest' })

    expect(hub.totals).toHaveBeenCalledWith({ ...THIRTY_DAYS, analysis: 'latest' })
  })

  it('goes away when its chip is removed', async () => {
    const { hub } = await open({ ...THIRTY_DAYS, analysis: 'latest' })

    fireEvent.click(screen.getByRole('button', { name: 'Remove filter Analysis is Latest' }))

    await waitFor(() =>
      expect(hub.analyses).toHaveBeenLastCalledWith({ ...THIRTY_DAYS, limit: 25, offset: 0 })
    )
  })
})
