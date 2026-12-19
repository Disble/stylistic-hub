// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { EMPTY_TOTALS } from '../../fake-hub'
import { periodRange, previousRange } from '../period'
import { recordHub } from './metrics-view.fixtures'
import { MetricsView } from './MetricsView'

beforeAll(() => {
  // happy-dom cancels Web Animations on unmount and reports it; Fluent skips motion without `animate`.
  Object.defineProperty(Element.prototype, 'animate', { value: undefined, configurable: true })
})
beforeEach(() => vi.useFakeTimers({ toFake: ['Date'], now: NOW }))
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

/** The clock the tests read: 18 December 2026, 15:30 UTC, which is a different day on some computers. */
const NOW = new Date('2026-12-18T15:30:00Z')

/** The range the last 30 days cover at `NOW`, in the days of the computer the tests run on. */
const THIRTY_DAYS = periodRange('30 days', NOW) as { from: string; to: string }
/** The range the last 7 days cover at `NOW`. */
const SEVEN_DAYS = periodRange('7 days', NOW) as { from: string; to: string }

/** Shows the view over an invented record and waits for its data. */
async function open(onOpenExplore = vi.fn(), onOpenProgress = vi.fn()) {
  const reads = recordHub()
  render(<MetricsView onOpenExplore={onOpenExplore} onOpenProgress={onOpenProgress} />)
  await screen.findByRole('heading', { level: 2, name: 'Tokens per day' })
  return { reads, onOpenExplore }
}

describe('the period', () => {
  it('opens on the last 30 days and says what the period before was', async () => {
    const { reads } = await open()

    expect(reads.totals).toHaveBeenCalledWith(expect.objectContaining(THIRTY_DAYS))
    expect(reads.totals).toHaveBeenCalledWith(expect.objectContaining(previousRange(THIRTY_DAYS)))
    expect(screen.getByRole('button', { name: '30 days', pressed: true })).toBeTruthy()
    expect(screen.getByText('9.0M tokens in this period · 8.1M in the 30 days before')).toBeTruthy()
  })

  it('asks for the last 7 days when picked, and compares with the 7 days before', async () => {
    const { reads } = await open()

    fireEvent.click(screen.getByRole('button', { name: '7 days' }))

    await screen.findByText(/in the 7 days before/)
    expect(reads.series).toHaveBeenLastCalledWith(expect.objectContaining(SEVEN_DAYS))
    expect(screen.getByText(/Under each figure, how it moved against the 7 days before/)).toBeTruthy()
  })

  it('asks for the whole record for All and compares with nothing', async () => {
    const { reads } = await open()

    fireEvent.click(screen.getByRole('button', { name: 'All' }))

    await waitFor(() => expect(screen.getByText('9.0M tokens in this period')).toBeTruthy())
    const last = reads.totals.mock.calls.at(-1)?.[0]
    expect(last?.from).toBeUndefined()
    expect(last?.to).toBeUndefined()
    expect(screen.queryByText(/days before/)).toBeNull()
  })

  it('shows two date fields for Custom and asks nothing anew until both are set', async () => {
    const { reads } = await open()
    const calls = reads.totals.mock.calls.length
    expect(screen.queryByLabelText('From')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Custom' }))
    fireEvent.change(await screen.findByLabelText('From'), { target: { value: '2026-12-01' } })

    expect(screen.getByRole('button', { name: 'Custom', pressed: true })).toBeTruthy()
    expect(screen.getByLabelText('To')).toBeTruthy()
    expect(reads.totals.mock.calls.length).toBe(calls)
  })

  it('asks for the chosen days, the last one whole, and compares with the same number of days before', async () => {
    const { reads } = await open()

    fireEvent.click(screen.getByRole('button', { name: 'Custom' }))
    fireEvent.change(await screen.findByLabelText('From'), { target: { value: '2026-12-01' } })
    fireEvent.change(screen.getByLabelText('To'), { target: { value: '2026-12-10' } })

    await screen.findByText(/in the 10 days before/)
    expect(reads.series).toHaveBeenLastCalledWith(
      expect.objectContaining({
        from: new Date(2026, 11, 1).toISOString(),
        to: new Date(2026, 11, 11).toISOString()
      })
    )
  })

  it('asks for the days still in the fields when Custom is picked again', async () => {
    const { reads } = await open()
    fireEvent.click(screen.getByRole('button', { name: 'Custom' }))
    fireEvent.change(await screen.findByLabelText('From'), { target: { value: '2026-12-01' } })
    fireEvent.change(screen.getByLabelText('To'), { target: { value: '2026-12-05' } })
    await screen.findByText(/in the 5 days before/)

    fireEvent.click(screen.getByRole('button', { name: '7 days' }))
    await screen.findByText(/in the 7 days before/)
    fireEvent.click(screen.getByRole('button', { name: 'Custom' }))

    await screen.findByText(/in the 5 days before/)
    expect(reads.series).toHaveBeenLastCalledWith(
      expect.objectContaining({
        from: new Date(2026, 11, 1).toISOString(),
        to: new Date(2026, 11, 6).toISOString()
      })
    )
  })

  it('says the day before, not 1 days before, for a one-day range', async () => {
    await open()
    fireEvent.click(screen.getByRole('button', { name: 'Custom' }))
    fireEvent.change(await screen.findByLabelText('From'), { target: { value: '2026-12-03' } })
    fireEvent.change(screen.getByLabelText('To'), { target: { value: '2026-12-03' } })

    await screen.findByText(/in the day before/)
    expect(screen.getByText(/how it moved against the day before/)).toBeTruthy()
    expect(screen.queryByText(/1 days/)).toBeNull()
  })

  it('hides the date fields again when another period is picked', async () => {
    await open()
    fireEvent.click(screen.getByRole('button', { name: 'Custom' }))
    await screen.findByLabelText('From')

    fireEvent.click(screen.getByRole('button', { name: '7 days' }))

    expect(screen.queryByLabelText('From')).toBeNull()
  })
})

describe('the prompt version notes', () => {
  it('writes since under the newest version of a step that began inside the period', async () => {
    await open()

    fireEvent.click(screen.getByRole('tab', { name: 'Prompt version' }))

    expect(await screen.findByText('since Dec 2')).toBeTruthy()
  })
})

describe('the document', () => {
  it('lists a document by its title, and by the start of its key when it has none', async () => {
    await open()

    fireEvent.click(screen.getByRole('combobox', { name: 'Document' }))

    expect(screen.getByRole('option', { name: 'Chapter notes' })).toBeTruthy()
    expect(screen.getByRole('option', { name: 'Document c21e44b8' })).toBeTruthy()
  })

  it('offers the documents of the period and asks only for the one picked', async () => {
    const { reads } = await open()

    fireEvent.click(screen.getByRole('combobox', { name: 'Document' }))
    expect(screen.getByRole('option', { name: 'All documents' })).toBeTruthy()
    fireEvent.click(screen.getByRole('option', { name: 'Document c21e44b8' }))

    await waitFor(() =>
      expect(reads.totals).toHaveBeenCalledWith(expect.objectContaining({ documentKey: 'c21e44b8aa' }))
    )
    expect(reads.series).toHaveBeenLastCalledWith(expect.objectContaining({ documentKey: 'c21e44b8aa' }))
    // The options stay those of the whole period, so the author can go back to another document.
    expect(reads.breakdown).toHaveBeenCalledWith(
      expect.not.objectContaining({ documentKey: expect.anything() })
    )
  })
})

describe('the chart', () => {
  it('switches between tokens and cost, with the totals of each', async () => {
    await open()

    const measure = within(screen.getByRole('group', { name: 'Measure' }))
    fireEvent.click(measure.getByRole('button', { name: 'Cost' }))

    expect(await screen.findByRole('heading', { level: 2, name: 'Cost per day' })).toBeTruthy()
    expect(screen.getByText('$25.87 in this period · $28.12 in the 30 days before')).toBeTruthy()
    expect(measure.getByRole('button', { name: 'Cost', pressed: true })).toBeTruthy()

    fireEvent.click(measure.getByRole('button', { name: 'Tokens' }))

    expect(await screen.findByRole('heading', { level: 2, name: 'Tokens per day' })).toBeTruthy()
  })
})

describe('the breakdown', () => {
  /** The names of the rows of the table, top to bottom. */
  const names = () =>
    within(screen.getByRole('table'))
      .getAllByRole('row')
      .slice(1)
      .map((r) => within(r).getAllByRole('button')[0]?.textContent)

  it('starts by document, the first tab', async () => {
    const { reads } = await open()

    expect(screen.getAllByRole('tab')[0]?.textContent).toBe('Document')
    expect(screen.getByRole('tab', { name: 'Document', selected: true })).toBeTruthy()
    await waitFor(() =>
      expect(reads.breakdown).toHaveBeenCalledWith(expect.objectContaining({ by: 'document' }))
    )
  })

  it('splits by step, with the largest cost first, each figure under its change against the period before', async () => {
    await open()
    fireEvent.click(screen.getByRole('tab', { name: 'Step' }))

    await screen.findByRole('button', { name: 'Correction' })
    expect(names()).toEqual(['Correction', 'Feedback', 'Static check'])
    const correction = screen.getByRole('button', { name: 'Correction' }).closest('tr') as HTMLElement
    expect(within(correction).getByText('145')).toBeTruthy()
    expect(within(correction).getByText('+9%')).toBeTruthy()
    expect(within(correction).getByText('-6%')).toBeTruthy()
    expect(within(correction).getByText('78%')).toBeTruthy()
    expect(within(correction).getByText('+5 pts')).toBeTruthy()
    expect(screen.getByText('no model')).toBeTruthy()
    expect(
      screen.getByText('Accepted is the share of decided suggestions you accepted; 10 are still pending.')
    ).toBeTruthy()
  })

  it('splits by the tab picked and reads that dimension', async () => {
    const { reads } = await open()

    fireEvent.click(screen.getByRole('tab', { name: 'Case' }))

    await screen.findByRole('button', { name: 'Improvement' })
    expect(reads.breakdown).toHaveBeenCalledWith(expect.objectContaining({ by: 'case', ...THIRTY_DAYS }))
    // A case has suggestions and no model calls, so it sorts by suggestions and shows no calls, tokens or cost.
    expect(names()).toEqual(['Improvement', 'Error'])
    expect(
      screen.getByText(
        'One model call returns suggestions of several cases, so calls, tokens and cost cannot be split this way.'
      )
    ).toBeTruthy()
  })

  it('sorts by the column picked, largest first', async () => {
    await open()
    fireEvent.click(screen.getByRole('tab', { name: 'Step' }))
    await screen.findByRole('button', { name: 'Correction' })

    const table = within(screen.getByRole('table'))
    fireEvent.click(table.getByRole('button', { name: /Model calls/ }))
    expect(names()).toEqual(['Correction', 'Feedback', 'Static check'])
    fireEvent.click(table.getByRole('button', { name: /Suggestions/ }))

    expect(names()).toEqual(['Correction', 'Feedback', 'Static check'])
    expect(table.getByRole('columnheader', { name: /Suggestions/ }).getAttribute('aria-sort')).toBe(
      'descending'
    )
    expect(table.getByRole('columnheader', { name: /Cost/ }).getAttribute('aria-sort')).toBeNull()
  })

  it('writes no change under the figures when the period has no bounds', async () => {
    await open()
    fireEvent.click(screen.getByRole('button', { name: 'All' }))
    await screen.findByText('9.0M tokens in this period')

    await waitFor(() => expect(screen.queryByText('+9%')).toBeNull())
    expect(screen.queryByText(/how it moved/)).toBeNull()
  })

  it('hands the filters of the row to the screen when the author opens it', async () => {
    const { onOpenExplore } = await open()

    fireEvent.click(screen.getByRole('tab', { name: 'Step' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Correction' }))

    expect(onOpenExplore).toHaveBeenCalledWith({ ...THIRTY_DAYS, step: 'correction' })
  })
})

describe('the cards that open Explore', () => {
  it('count the analyses, model calls and suggestions of the period', async () => {
    await open()

    for (const [figure, noun, link] of [
      ['31', 'analyses in this period', 'Explore analyses'],
      ['300', 'model calls in this period', 'Explore model calls'],
      ['100', 'suggestions in this period', 'Explore suggestions']
    ] as const) {
      const card = screen.getByRole('group', { name: noun })
      expect(within(card).getByText(figure)).toBeTruthy()
      expect(within(card).getByText(noun)).toBeTruthy()
      expect(within(card).getByRole('button', { name: link })).toBeTruthy()
    }
  })

  it.each([
    ['Explore analyses', 'analyses'],
    ['Explore model calls', 'requests'],
    ['Explore suggestions', 'suggestions']
  ])('hand the period of the header to the screen with the list: %s', async (link, list) => {
    const { onOpenExplore } = await open()

    fireEvent.click(screen.getByRole('button', { name: link }))

    expect(onOpenExplore).toHaveBeenCalledWith(THIRTY_DAYS, list)
  })

  it('hand the document of the header along with the period', async () => {
    const { reads, onOpenExplore } = await open()
    fireEvent.click(screen.getByRole('combobox', { name: 'Document' }))
    fireEvent.click(screen.getByRole('option', { name: 'Document c21e44b8' }))
    await waitFor(() =>
      expect(reads.totals).toHaveBeenCalledWith(expect.objectContaining({ documentKey: 'c21e44b8aa' }))
    )

    fireEvent.click(screen.getByRole('button', { name: 'Explore analyses' }))

    expect(onOpenExplore).toHaveBeenCalledWith({ ...THIRTY_DAYS, documentKey: 'c21e44b8aa' }, 'analyses')
  })
})

describe('what the screen shows instead of data', () => {
  it('says nothing was recorded for a period with no analysis', async () => {
    recordHub({ totals: async () => EMPTY_TOTALS, series: async () => [], breakdown: async () => [] })
    render(<MetricsView onOpenExplore={vi.fn()} onOpenProgress={vi.fn()} />)

    expect(await screen.findByText('Nothing recorded in this period')).toBeTruthy()
    expect(screen.queryByRole('heading', { name: 'Breakdown' })).toBeNull()
    // The controls stay, so the author can pick another period.
    expect(screen.getByRole('button', { name: 'All' })).toBeTruthy()
  })

  it('shows the failure of a read the server answered with an error', async () => {
    recordHub({
      totals: async () => {
        throw new Error('The hub server answered 500.')
      }
    })
    render(<MetricsView onOpenExplore={vi.fn()} onOpenProgress={vi.fn()} />)

    expect(await screen.findByText('The hub server answered 500.')).toBeTruthy()
  })
})

describe('Progress', () => {
  it('is where the author charts are: Metrics shows none of them, and links there', async () => {
    const onOpenProgress = vi.fn()
    await open(vi.fn(), onOpenProgress)

    expect(screen.queryByRole('heading', { level: 2, name: 'Accepted per week' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'How your suggestions land is in Progress' }))

    expect(onOpenProgress).toHaveBeenCalledTimes(1)
  })
})
