// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { fakeHub, RUNNING, serverLifecycle, STARTING } from '../../fake-hub'
import { periodRange } from '../period'
import { ExploreView } from './ExploreView'
import { exploreHub } from './explore-view.fixtures'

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

/** Shows the view over an invented record, opened on `filter`, and waits for its first rows. */
async function open(filter = THIRTY_DAYS as Parameters<typeof ExploreView>[0]['filter'], hub = exploreHub()) {
  const onBack = vi.fn()
  const onOpenAnalysis = vi.fn()
  render(<ExploreView filter={filter} onBack={onBack} onOpenAnalysis={onOpenAnalysis} />)
  await screen.findByRole('table')
  return { hub, onBack, onOpenAnalysis }
}

/** The text of the cells of each body row of the table on screen. */
function rows(): string[][] {
  return within(screen.getByRole('table'))
    .getAllByRole('row')
    .slice(1)
    .map((row) =>
      within(row)
        .getAllByRole('cell')
        .map((cell) => cell.textContent ?? '')
    )
}

/** Opens Add filter, picks `field` and then `value` (or types it), and presses Add. */
async function addFilter(field: string, value: string) {
  fireEvent.click(screen.getByRole('button', { name: 'Add filter' }))
  fireEvent.click(await screen.findByRole('combobox', { name: 'Field' }))
  fireEvent.click(await screen.findByRole('option', { name: field }))
  const input = screen.queryByRole('spinbutton')
  if (input) fireEvent.change(input, { target: { value } })
  else {
    fireEvent.click(await screen.findByRole('combobox', { name: 'Value' }))
    fireEvent.click(await screen.findByRole('option', { name: value }))
  }
  fireEvent.click(screen.getByRole('button', { name: 'Add' }))
}

describe('what it opens on', () => {
  it('asks for the analyses of the period and the document it came with, and shows them as chips', async () => {
    const { hub } = await open({ ...THIRTY_DAYS, documentKey: '7f3a91c2d0' })

    expect(hub.analyses).toHaveBeenCalledWith({
      ...THIRTY_DAYS,
      documentKey: '7f3a91c2d0',
      limit: 25,
      offset: 0
    })
    expect(screen.getByRole('button', { name: 'Analyses', pressed: true })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Remove filter Period is Last 30 days' })).toBeTruthy()
    expect(
      await screen.findByRole('button', { name: 'Remove filter Document is Chapter notes' })
    ).toBeTruthy()
  })

  it('opens on the model calls for a step, a model or a prompt version', async () => {
    const { hub } = await open({ ...THIRTY_DAYS, step: 'correction' })

    expect(hub.requests).toHaveBeenCalledWith({
      ...THIRTY_DAYS,
      step: 'correction',
      sort: 'started',
      limit: 25,
      offset: 0
    })
    expect(screen.getByRole('button', { name: 'Model calls', pressed: true })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Remove filter Step is Correction' })).toBeTruthy()
  })

  it('names a prompt version by its step and its hash once the options arrive', async () => {
    await open({ promptVersion: 'a41c9e2' })

    expect(
      await screen.findByRole('button', { name: 'Remove filter Prompt version is correction · a41c9e2' })
    ).toBeTruthy()
  })

  it('opens on the suggestions for a case, and has no period chip when the period is all', async () => {
    const { hub } = await open({ case: 'variante' })

    expect(hub.suggestions).toHaveBeenCalledWith({ case: 'variante', limit: 25, offset: 0 })
    expect(screen.getByRole('button', { name: 'Suggestions', pressed: true })).toBeTruthy()
    expect(screen.queryByRole('button', { name: /Remove filter Period/ })).toBeNull()
    expect(screen.getByRole('button', { name: 'Remove filter Case is Variant' })).toBeTruthy()
  })

  it('goes back when the Metrics link of the breadcrumb is pressed', async () => {
    const { onBack } = await open()

    fireEvent.click(screen.getByRole('button', { name: 'Metrics' }))

    expect(onBack).toHaveBeenCalled()
    expect(screen.getByRole('heading', { level: 1, name: 'Explore' })).toBeTruthy()
  })
})

describe('the order of the chips', () => {
  /** The chips on screen, as `Field value`, left to right. */
  function chips(): string[] {
    return screen
      .getAllByRole('button', { name: /^Remove filter / })
      .map((button) => (button.getAttribute('aria-label') ?? '').replace('Remove filter ', ''))
  }

  it('lists a case before the period for suggestions, and the period first for analyses', async () => {
    await open({ ...THIRTY_DAYS, documentKey: '7f3a91c2d0', case: 'variante' })
    await screen.findByRole('button', { name: 'Remove filter Document is Chapter notes' })
    expect(chips()).toEqual(['Case is Variant', 'Period is Last 30 days', 'Document is Chapter notes'])
    cleanup()

    await open({ ...THIRTY_DAYS, documentKey: '7f3a91c2d0' })
    await screen.findByRole('button', { name: 'Remove filter Document is Chapter notes' })
    expect(chips()).toEqual(['Period is Last 30 days', 'Document is Chapter notes'])
  })

  it('lists the step and the prompt version before the period for model calls', async () => {
    await open({ ...THIRTY_DAYS, promptVersion: 'a41c9e2', step: 'correction' })

    expect(chips().map((chip) => chip.split(' is ')[0])).toEqual(['Step', 'Prompt version', 'Period'])
  })

  it('puts a filter the author adds where the list orders it, not after the period it came with', async () => {
    await open({ ...THIRTY_DAYS, step: 'correction' })

    await addFilter('Duration', '40')
    await addFilter('Rejected suggestions', '3')

    expect(chips()).toEqual([
      'Step is Correction',
      'Duration over 40 s',
      'Rejected suggestions at least 3',
      'Period is Last 30 days'
    ])
  })
})

describe('the three lists', () => {
  it('writes the analyses with their status, figures and a dash for what the record lacks', async () => {
    await open({ ...THIRTY_DAYS, documentKey: '7f3a91c2d0' })

    expect(rows()).toEqual([
      ['Dec 17, 19:05', 'Completed', 'Chapter notes', '6', '13', '214K', '$0.66', '58', '6 min 48 s'],
      ['Dec 17, 08:12', 'Failed', 'Document c21e44b8', '3', '3', '41.2K', '$0.13', '8', '1 min 2 s'],
      ['Before the record', '–', 'No document', '–', '–', '–', '–', '4', '–']
    ])
  })

  it('writes the model calls with the start of the text the model received', async () => {
    await open({ step: 'correction' })

    expect(rows()[0]).toEqual([
      'Dec 17, 19:09',
      'Chapter notes · part 4',
      'Texto recibido número 0, inventado para la prueba.',
      '1 min 12 s',
      '41.8K',
      '$0.19',
      '14',
      '6'
    ])
  })

  it('writes a replacement as the original struck through, an arrow and the new text, and a comment by its reason', async () => {
    await open({ case: 'variante' })

    const [replacement, comment] = rows()
    expect(replacement).toEqual([
      'Dec 17, 19:09',
      'Variant',
      'a fin de que → para que',
      'Rejected',
      'Correction',
      'Chapter notes · part 1'
    ])
    expect(comment).toEqual([
      'Dec 17, 19:07',
      '–',
      'Palabra vaga.',
      'Pending',
      'Preference pass',
      'Document 7f3a91c2 · part 3'
    ])
    expect(getComputedStyle(screen.getByText('a fin de que')).textDecorationLine).toBe('line-through')
  })

  it('shows the suggestions when the author picks them, and keeps only the chips that list can apply', async () => {
    const { hub } = await open({ ...THIRTY_DAYS, step: 'correction' })

    fireEvent.click(screen.getByRole('button', { name: 'Suggestions' }))

    await waitFor(() =>
      expect(hub.suggestions).toHaveBeenCalledWith({ ...THIRTY_DAYS, limit: 25, offset: 0 })
    )
    expect(screen.queryByRole('button', { name: /Remove filter Step/ })).toBeNull()
    expect(screen.getByRole('button', { name: /Remove filter Period/ })).toBeTruthy()
    expect(await screen.findByText('Variant')).toBeTruthy()
  })

  it('opens the analysis of a row with the time it started, and does not link a call with no analysis', async () => {
    const { onOpenAnalysis } = await open({ step: 'correction' })

    fireEvent.click(screen.getByRole('button', { name: 'Dec 17, 19:09' }))

    expect(onOpenAnalysis).toHaveBeenCalledWith('an-1', 'Dec 17, 19:09')
    expect(screen.queryByRole('button', { name: 'Dec 17, 19:08' })).toBeNull()
    expect(screen.getByText('Dec 17, 19:08')).toBeTruthy()
  })
})

describe('the line over the table', () => {
  it('says how many analyses match and what they cost, from the totals of the same filters', async () => {
    const { hub } = await open({ ...THIRTY_DAYS, documentKey: '7f3a91c2d0' })

    expect(hub.totals).toHaveBeenCalledWith({ ...THIRTY_DAYS, documentKey: '7f3a91c2d0' })
    expect(await screen.findByText('3 analyses match · $17.52 · 6.1M tokens · 566 suggestions')).toBeTruthy()
  })

  it('adds how many suggestions were rejected for the model calls, from the sums the page carries, not the totals', async () => {
    const { hub } = await open({ step: 'correction' })
    expect(hub.totals).not.toHaveBeenCalled()

    expect(
      await screen.findByText('30 model calls match · $17.52 · 6.1M tokens · 566 suggestions, 97 rejected')
    ).toBeTruthy()
  })

  it('says where the suggestions come from, from the answer, and asks the totals nothing', async () => {
    const { hub } = await open({ case: 'variante' })

    expect(await screen.findByText('2 suggestions match · from 38 model calls in 22 analyses')).toBeTruthy()
    expect(hub.totals).not.toHaveBeenCalled()
  })

  it('keeps the figures of the model calls with a threshold or a search, which the page sums with its filters', async () => {
    const { hub } = await open({ step: 'correction' })
    await screen.findByText(/30 model calls match ·/)
    await addFilter('Duration', '40')

    expect(await screen.findByText(/30 model calls match · \$17.52/)).toBeTruthy()
    expect(hub.requests).toHaveBeenLastCalledWith(expect.objectContaining({ minDurationMs: 40_000 }))
  })

  it('says only how many analyses match when the totals cannot add them up: a search', async () => {
    await open({ ...THIRTY_DAYS })
    await screen.findByText(/analyses match ·/)

    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'razones' } })
    await act(async () => {
      await vi.advanceTimersByTimeAsync(400)
    })

    expect(await screen.findByText(/^\d+ analyses match$/)).toBeTruthy()
  })
})

describe('the filters', () => {
  it('asks again with a filter the author adds, and shows it as a chip', async () => {
    const { hub } = await open({ step: 'correction' })

    await addFilter('Model', 'claude-sonnet-5-5')

    await waitFor(() =>
      expect(hub.requests).toHaveBeenLastCalledWith(
        expect.objectContaining({ step: 'correction', model: 'claude-sonnet-5-5' })
      )
    )
    expect(screen.getByRole('button', { name: 'Remove filter Model is claude-sonnet-5-5' })).toBeTruthy()
  })

  it('asks for a duration in milliseconds when it is typed in seconds, and for a count of rejections', async () => {
    const { hub } = await open({ step: 'correction' })

    await addFilter('Duration', '40')
    await addFilter('Rejected suggestions', '3')

    await waitFor(() =>
      expect(hub.requests).toHaveBeenLastCalledWith(
        expect.objectContaining({ minDurationMs: 40_000, minRejected: 3 })
      )
    )
    expect(screen.getByRole('button', { name: 'Remove filter Duration over 40 s' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Remove filter Rejected suggestions at least 3' })).toBeTruthy()
  })

  it('replaces the chip of a field the author sets again', async () => {
    await open({ step: 'correction' })

    await addFilter('Step', 'Feedback')

    expect(await screen.findByRole('button', { name: 'Remove filter Step is Feedback' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Remove filter Step is Correction' })).toBeNull()
  })

  it('sets the period to the last 7 days', async () => {
    const { hub } = await open({ step: 'correction' })

    await addFilter('Period', 'Last 7 days')

    await waitFor(() => expect(hub.requests).toHaveBeenLastCalledWith(expect.objectContaining(SEVEN_DAYS)))
    expect(screen.getByRole('button', { name: 'Remove filter Period is Last 7 days' })).toBeTruthy()
  })

  it('sets the period to all time, with no bounds', async () => {
    const { hub } = await open({ step: 'correction', ...THIRTY_DAYS })

    await addFilter('Period', 'All time')

    await waitFor(() =>
      expect(hub.requests).toHaveBeenLastCalledWith(
        expect.not.objectContaining({ from: expect.anything(), to: expect.anything() })
      )
    )
    expect(screen.getByRole('button', { name: 'Remove filter Period is All time' })).toBeTruthy()
  })

  it("sets the period to two days the author types, from the computer's midnight to the one after the last", async () => {
    const { hub } = await open({ step: 'correction' })
    fireEvent.click(screen.getByRole('button', { name: 'Add filter' }))
    fireEvent.click(await screen.findByRole('combobox', { name: 'Field' }))
    fireEvent.click(await screen.findByRole('option', { name: 'Period' }))
    fireEvent.click(await screen.findByRole('combobox', { name: 'Value' }))
    fireEvent.click(await screen.findByRole('option', { name: 'Custom' }))
    const add = screen.getByRole('button', { name: 'Add' }) as HTMLButtonElement
    expect(add.disabled).toBe(true)
    fireEvent.change(screen.getByLabelText('From'), { target: { value: '2026-12-01' } })
    fireEvent.change(screen.getByLabelText('To'), { target: { value: '2026-12-10' } })
    expect(add.disabled).toBe(false)
    fireEvent.click(add)

    await waitFor(() =>
      expect(hub.requests).toHaveBeenLastCalledWith(
        expect.objectContaining({
          from: new Date(2026, 11, 1).toISOString(),
          to: new Date(2026, 11, 11).toISOString()
        })
      )
    )
    expect(screen.getByRole('button', { name: 'Remove filter Period is Dec 1 – Dec 10' })).toBeTruthy()
  })

  it('offers a suggestion filter by what the author decided', async () => {
    const { hub } = await open({ case: 'variante' })

    await addFilter('Decision', 'Rejected')

    await waitFor(() =>
      expect(hub.suggestions).toHaveBeenLastCalledWith(
        expect.objectContaining({ case: 'variante', decision: 'reject' })
      )
    )
  })

  it('offers category and severity beside the case, with the values the hub knows as stored', async () => {
    const { hub } = await open({ case: 'variante' })
    fireEvent.click(screen.getByRole('button', { name: 'Add filter' }))
    fireEvent.click(await screen.findByRole('combobox', { name: 'Field' }))
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual(
      expect.arrayContaining(['Category', 'Severity'])
    )
    fireEvent.click(screen.getByRole('option', { name: 'Category' }))
    fireEvent.click(await screen.findByRole('combobox', { name: 'Value' }))
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual([
      'ortografia',
      'gramatica',
      'puntuacion',
      'tipografia',
      'lexico',
      'estilo'
    ])
    fireEvent.click(screen.getByRole('option', { name: 'gramatica' }))
    fireEvent.click(screen.getByRole('button', { name: 'Add' }))

    expect(await screen.findByRole('button', { name: 'Remove filter Category is gramatica' })).toBeTruthy()
    await waitFor(() =>
      expect(hub.suggestions).toHaveBeenLastCalledWith(
        expect.objectContaining({ case: 'variante', category: 'gramatica' })
      )
    )
    await addFilter('Severity', 'high')
    await waitFor(() =>
      expect(hub.suggestions).toHaveBeenLastCalledWith(expect.objectContaining({ severity: 'high' }))
    )
  })

  it('opens on the suggestions for a category or a severity', async () => {
    const { hub } = await open({ severity: 'low' })

    expect(screen.getByRole('button', { name: 'Suggestions', pressed: true })).toBeTruthy()
    expect(hub.suggestions).toHaveBeenCalledWith({ severity: 'low', limit: 25, offset: 0 })
    expect(screen.getByRole('button', { name: 'Remove filter Severity is low' })).toBeTruthy()
  })

  it('does not add a filter until its field has a value', async () => {
    await open({ step: 'correction' })
    fireEvent.click(screen.getByRole('button', { name: 'Add filter' }))
    fireEvent.click(await screen.findByRole('combobox', { name: 'Field' }))
    fireEvent.click(await screen.findByRole('option', { name: 'Duration' }))

    expect(screen.getByRole('button', { name: 'Add' }).hasAttribute('disabled')).toBe(true)
    fireEvent.change(screen.getByRole('spinbutton'), { target: { value: '0' } })
    expect(screen.getByRole('button', { name: 'Add' }).hasAttribute('disabled')).toBe(true)
  })

  it('asks again without a chip the author removes', async () => {
    const { hub } = await open({ ...THIRTY_DAYS, step: 'correction' })

    fireEvent.click(screen.getByRole('button', { name: 'Remove filter Period is Last 30 days' }))

    await waitFor(() =>
      expect(hub.requests).toHaveBeenLastCalledWith({
        step: 'correction',
        sort: 'started',
        limit: 25,
        offset: 0
      })
    )
    expect(screen.queryByRole('button', { name: /Remove filter Period/ })).toBeNull()
  })
})

describe('the search', () => {
  it('asks the model calls and the suggestions for what the author types, once they pause', async () => {
    const { hub } = await open({ step: 'correction' })

    fireEvent.change(screen.getByRole('textbox', { name: 'Search in what the model received or returned' }), {
      target: { value: ' inventado ' }
    })

    await waitFor(() =>
      expect(hub.requests).toHaveBeenLastCalledWith(
        expect.objectContaining({ search: 'inventado', offset: 0 })
      )
    )
    fireEvent.click(screen.getByRole('button', { name: 'Suggestions' }))
    expect(
      screen.getByRole('textbox', { name: 'Search in the original text, the replacement or the reason' })
    ).toHaveProperty('value', '')
  })

  it('asks the analyses for the text of their parts', async () => {
    const { hub } = await open(THIRTY_DAYS)

    fireEvent.change(screen.getByRole('textbox', { name: 'Search in the text of the parts' }), {
      target: { value: 'razones' }
    })

    await waitFor(() =>
      expect(hub.analyses).toHaveBeenLastCalledWith(expect.objectContaining({ search: 'razones', offset: 0 }))
    )
  })
})

describe('the order', () => {
  it('sorts the model calls by duration when the author picks that column, and back by start', async () => {
    const { hub } = await open({ step: 'correction' })
    expect(screen.getByRole('button', { name: 'Started ↓' })).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Duration' }))

    await waitFor(() =>
      expect(hub.requests).toHaveBeenLastCalledWith(expect.objectContaining({ sort: 'duration' }))
    )
    expect(screen.getByRole('button', { name: 'Duration ↓' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Started' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Started' }))
    await waitFor(() =>
      expect(hub.requests).toHaveBeenLastCalledWith(expect.objectContaining({ sort: 'started' }))
    )
  })

  it('marks the column the other lists are in order by, which the author cannot change', async () => {
    await open(THIRTY_DAYS)

    expect(screen.getByRole('columnheader', { name: 'Started ↓' }).getAttribute('aria-sort')).toBe(
      'descending'
    )
    expect(screen.queryByRole('button', { name: /Started/ })).toBeNull()
  })
})

describe('Show more', () => {
  it('asks for the next page, adds it under the rows and says how many are shown', async () => {
    const { hub } = await open({ step: 'correction' })
    expect(screen.getByText('25 of 30')).toBeTruthy()
    expect(rows()).toHaveLength(25)

    fireEvent.click(screen.getByRole('button', { name: 'Show more' }))

    expect(await screen.findByText('30 of 30')).toBeTruthy()
    expect(hub.requests).toHaveBeenLastCalledWith(expect.objectContaining({ offset: 25, limit: 25 }))
    expect(rows()).toHaveLength(30)
    expect(screen.queryByRole('button', { name: 'Show more' })).toBeNull()
  })

  it('offers no more when everything is shown', async () => {
    await open(THIRTY_DAYS)

    expect(screen.getByText('3 of 3')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Show more' })).toBeNull()
  })

  it('keeps the rows and says so when the next page cannot be read', async () => {
    const hub = exploreHub()
    const read = hub.requests.getMockImplementation()!
    hub.requests.mockImplementation(async (query) => {
      if (query.offset) throw new Error('The hub server answered 500.')
      return read(query)
    })
    await open({ step: 'correction' }, hub)

    fireEvent.click(screen.getByRole('button', { name: 'Show more' }))

    expect(await screen.findByText('The hub server answered 500.')).toBeTruthy()
    expect(rows()).toHaveLength(25)
  })
})

describe('a page that arrives late', () => {
  it('is dropped when the author changed a filter while it was on its way', async () => {
    const hub = exploreHub()
    const read = hub.requests.getMockImplementation()!
    let release: () => void = () => undefined
    hub.requests.mockImplementation(async (query) => {
      if (query.offset) await new Promise<void>((resolve) => (release = resolve))
      return read(query)
    })
    await open({ ...THIRTY_DAYS, step: 'correction' }, hub)
    fireEvent.click(screen.getByRole('button', { name: 'Show more' }))
    await waitFor(() =>
      expect(hub.requests).toHaveBeenLastCalledWith(expect.objectContaining({ offset: 25 }))
    )

    fireEvent.click(screen.getByRole('button', { name: 'Remove filter Period is Last 30 days' }))
    await waitFor(() =>
      expect(hub.requests).toHaveBeenLastCalledWith({
        step: 'correction',
        sort: 'started',
        limit: 25,
        offset: 0
      })
    )
    await act(async () => release())

    expect(rows()).toHaveLength(25)
    expect(screen.getByText('25 of 30')).toBeTruthy()
  })
})

describe('what it shows instead of rows', () => {
  it('says nothing matches, and keeps the filters so the author can remove one', async () => {
    exploreHub({ analyses: async () => ({ items: [], total: 0 }) })
    render(<ExploreView filter={THIRTY_DAYS} onBack={vi.fn()} onOpenAnalysis={vi.fn()} />)

    expect(await screen.findByText('Nothing matches these filters')).toBeTruthy()
    expect(screen.queryByRole('table')).toBeNull()
    expect(screen.getByRole('button', { name: 'Remove filter Period is Last 30 days' })).toBeTruthy()
  })

  it('shows the failure of a read the server answered with an error', async () => {
    exploreHub({
      analyses: async () => {
        throw new Error('The hub server answered 500.')
      }
    })
    render(<ExploreView filter={THIRTY_DAYS} onBack={vi.fn()} onOpenAnalysis={vi.fn()} />)

    expect(await screen.findByText('The hub server answered 500.')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Metrics' })).toBeTruthy()
  })

  it('shows the failure of the options a filter offers', async () => {
    exploreHub({
      breakdown: async () => {
        throw new Error('The hub server answered 500.')
      }
    })
    render(<ExploreView filter={THIRTY_DAYS} onBack={vi.fn()} onOpenAnalysis={vi.fn()} />)

    expect(await screen.findByText('The hub server answered 500.')).toBeTruthy()
  })

  it('waits for the server to run, then shows the rows', async () => {
    const lifecycle = serverLifecycle(STARTING)
    exploreHub()
    window.hub = fakeHub({ server: lifecycle.server, observability: window.hub.observability })
    render(<ExploreView filter={THIRTY_DAYS} onBack={vi.fn()} onOpenAnalysis={vi.fn()} />)

    expect(await screen.findByText('Starting the hub server…')).toBeTruthy()
    act(() => lifecycle.set(RUNNING))

    expect(await screen.findByRole('table')).toBeTruthy()
  })
})
