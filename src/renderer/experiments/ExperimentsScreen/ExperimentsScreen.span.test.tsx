// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { recordedDetail } from '../../datasets/recorded-parts/recorded-parts.fixtures'
import { ExperimentsScreen } from './ExperimentsScreen'
import {
  doneTest,
  experimentOf,
  experimentsHub,
  spanDoneTest,
  spanTestOf
} from './experiments-screen.fixtures'

beforeAll(() => {
  // happy-dom cancels Web Animations on unmount and reports it; Fluent skips motion without `animate`.
  Object.defineProperty(Element.prototype, 'animate', { value: undefined, configurable: true })
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

/** Opens the first experiment of a hub whose record has the invented analysis, and waits for its tests step. */
async function openExperiment() {
  const hub = experimentsHub([experimentOf([spanTestOf('t-1')])])
  window.hub.observability.analysis = vi.fn(async () => recordedDetail())
  render(<ExperimentsScreen />)
  await screen.findByRole('table', { name: 'Experiments' })
  fireEvent.click(screen.getAllByRole('button', { name: 'Open' })[0]!)
  await screen.findByRole('region', { name: 'Step 2: Tests' })
  return hub
}

describe('a planned test of one recorded step', () => {
  it('shows it as a recorded step with its estimate, changes, expectation and one Start, without parts or a part link', async () => {
    const hub = await openExperiment()
    const test = within(await screen.findByRole('region', { name: 'Test 1' }))

    expect(test.getByText('Planned')).toBeTruthy()
    expect(test.getByText('Replays recorded step feedback')).toBeTruthy()
    expect(test.queryByText(/Replays part/)).toBeNull()
    expect(test.queryByRole('button', { name: 'Open the part' })).toBeNull()
    expect(test.getByText('About $0.02 · 1 model request')).toBeTruthy()
    expect(test.getByText('1 change in 1 step')).toBeTruthy()
    expect(test.getByText('Your agent expects')).toBeTruthy()
    expect(test.getByText('The feedback stops rewriting the author’s sentences.')).toBeTruthy()
    expect(test.getAllByRole('button', { name: 'Start test' })).toHaveLength(1)
    expect(window.hub.observability.analysis).not.toHaveBeenCalledWith('')
    expect(hub.get).toHaveBeenCalledWith('e-1')
  })

  it('labels a plan that carries no known step as a recorded request by its id', async () => {
    const hub = experimentsHub([
      experimentOf([spanTestOf('t-1', { spanId: 'req-7781', edits: [], expects: null })])
    ])
    window.hub.observability.analysis = vi.fn(async () => recordedDetail())
    render(<ExperimentsScreen />)
    await screen.findByRole('table', { name: 'Experiments' })
    fireEvent.click(screen.getAllByRole('button', { name: 'Open' })[0]!)
    const test = within(await screen.findByRole('region', { name: 'Test 1' }))

    expect(test.getByText('Replays recorded request req-7781')).toBeTruthy()
    expect(test.getByText('No change: it runs the hub as it is')).toBeTruthy()
    expect(test.getByText('Your agent did not say what it expects.')).toBeTruthy()
    expect(hub.get).toHaveBeenCalledWith('e-1')
  })

  it('starts the recorded-step test once with the same one-click confirmation', async () => {
    const { startTest } = await openExperiment()
    const test = within(await screen.findByRole('region', { name: 'Test 1' }))
    const start = test.getByRole('button', { name: 'Start test' })

    fireEvent.click(start)
    fireEvent.click(start)

    await waitFor(() => expect(startTest).toHaveBeenCalledOnce())
    expect(startTest).toHaveBeenCalledWith('t-1')
  })
})

describe('the list of every test of an experiment with a span test', () => {
  it('shows the recorded step with a neutral verdict and placeholders, keeps the part row, skips part metadata for spans and opens the span result', async () => {
    const span = { ...spanDoneTest('t-2'), analysisId: 'an-span' }
    experimentsHub([experimentOf([doneTest('t-1'), span], { state: 'closed' })])
    const analysis = vi.mocked(window.hub.observability.analysis)
    render(<ExperimentsScreen />)
    await screen.findByRole('table', { name: 'Experiments' })
    fireEvent.click(screen.getAllByRole('button', { name: 'Open' })[0]!)
    fireEvent.click(await screen.findByRole('button', { name: 'All tests of this experiment' }))
    const table = within(await screen.findByRole('table', { name: 'Tests' }))
    const [spanRow, partRow] = table.getAllByRole('row').slice(1)

    expect(within(spanRow!).queryByText(/No clear damage shows in any part/)).toBeNull()
    expect(within(spanRow!).queryByText('0 parts')).toBeNull()
    expect(within(spanRow!).getByText('recorded step feedback')).toBeTruthy()
    expect(
      within(spanRow!).getByText('No automatic verdict: the two answers are yours to compare.')
    ).toBeTruthy()
    expect(within(spanRow!).getByText('$0.02')).toBeTruthy()
    expect(within(partRow!).getByText('Chapter notes')).toBeTruthy()
    expect(
      within(partRow!).getByText('The failure did not repeat; no clear damage in the rest.')
    ).toBeTruthy()
    expect(analysis).not.toHaveBeenCalledWith('an-span')
    expect(analysis).toHaveBeenCalledWith('an-1')

    fireEvent.click(within(spanRow!).getByRole('button', { name: 'Open' }))

    expect(await screen.findByRole('region', { name: 'Expectation' })).toBeTruthy()
    expect(screen.getByRole('heading', { level: 1, name: /recorded step feedback$/ })).toBeTruthy()
  })
})
