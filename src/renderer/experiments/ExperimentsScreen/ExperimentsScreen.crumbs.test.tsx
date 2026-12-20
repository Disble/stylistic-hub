// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { recordedDetail } from '../../datasets/recorded-parts/recorded-parts.fixtures'
import type { ExperimentNav } from '../experiment-nav'
import { ResultPage } from '../result-page'
import { ExperimentsScreen } from './ExperimentsScreen'
import { ProblemView } from './ProblemView'
import { doneTest, experimentOf, experimentsHub, replayRecord, testOf } from './experiments-screen.fixtures'

beforeAll(() => {
  // happy-dom cancels Web Animations on unmount and reports it; Fluent skips motion without `animate`.
  Object.defineProperty(Element.prototype, 'animate', { value: undefined, configurable: true })
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

/** The place of the one closed experiment of these tests. */
const CLOSED = experimentOf([doneTest('t-1')], { state: 'closed' })

/** Opens the closed experiment, goes to its report and into the result of its test. */
async function openResult() {
  const hub = experimentsHub([CLOSED])
  render(<ExperimentsScreen />)
  await screen.findByRole('table', { name: 'Experiments' })
  fireEvent.click(screen.getByRole('button', { name: 'Open' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Open report' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Test 1' }))
  await screen.findByRole('region', { name: 'Verdict' })
  return hub
}

/** The breadcrumb link of the screen with this name. */
const crumb = (name: string | RegExp) =>
  within(screen.getByRole('navigation', { name: /breadcrumb/i })).getByRole('button', { name })

describe('the breadcrumbs of the results screens', () => {
  it('lead back from a tab of a result to the result, to the experiment and to the list', async () => {
    await openResult()
    fireEvent.click(screen.getByRole('tab', { name: 'Step detail' }))
    await screen.findByRole('button', { name: /Correction/ })

    fireEvent.click(crumb(/^Test 1 · part/))
    expect(await screen.findByRole('region', { name: 'Verdict' })).toBeTruthy()
    fireEvent.click(crumb('Dialogue dash after speech'))
    expect(await screen.findByRole('region', { name: 'Step 3: Results' })).toBeTruthy()
  })

  it('lead from the report and from the list of tests back to the experiment, and from a result to the list', async () => {
    await openResult()
    fireEvent.click(crumb('Experiments'))
    expect(await screen.findByRole('table', { name: 'Experiments' })).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Open' }))
    fireEvent.click(await screen.findByRole('button', { name: 'All tests of this experiment' }))
    await screen.findByRole('table', { name: 'Tests' })
    fireEvent.click(crumb('Dialogue dash after speech'))
    fireEvent.click(await screen.findByRole('button', { name: 'Open report' }))
    await screen.findByRole('region', { name: 'Outcome' })
    fireEvent.click(crumb('Dialogue dash after speech'))
    expect(await screen.findByRole('region', { name: 'Step 3: Results' })).toBeTruthy()
  })

  it('lead from a part of a test of several back to the table of every part', async () => {
    const done = doneTest('t-1')
    const part = done.result!.parts[0]!
    const several = {
      ...done,
      parts: [done.parts[0]!, { chunkId: 'c-1', part: 1 }],
      result: { ...done.result!, parts: [part, { ...part, part: 1 }] }
    }
    experimentsHub([experimentOf([several], { state: 'closed' })])
    render(<ExperimentsScreen />)
    await screen.findByRole('table', { name: 'Experiments' })
    fireEvent.click(screen.getByRole('button', { name: 'Open' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Open report' }))
    fireEvent.click(await screen.findByRole('button', { name: /Test 1 · 2 parts/ }))
    fireEvent.click(await screen.findByRole('button', { name: 'Part 2' }))
    await screen.findByRole('region', { name: 'Verdict' })

    fireEvent.click(crumb(/^Test 1 · part 2/))

    expect(await screen.findByRole('table', { name: 'Parts of the test' })).toBeTruthy()
    fireEvent.click(crumb('Dialogue dash after speech'))
    expect(await screen.findByRole('region', { name: 'Step 3: Results' })).toBeTruthy()
  })
})

describe('the step detail', () => {
  it('says what a side that did not run the step lacks, and shows both sides of one that ran', async () => {
    const hub = await openResult()
    hub.testRecord.mockImplementation(async (testId: string) => {
      const record = replayRecord(testId)
      return { ...record, spans: record.spans.filter(({ step }) => step !== 'correction') }
    })
    cleanup()
    render(<ExperimentsScreen />)
    await screen.findByRole('table', { name: 'Experiments' })
    fireEvent.click(screen.getByRole('button', { name: 'Open' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Open report' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Test 1' }))
    await screen.findByRole('region', { name: 'Verdict' })
    fireEvent.click(screen.getByRole('tab', { name: 'Step detail' }))

    fireEvent.click(await screen.findByRole('button', { name: /Correction/ }))

    expect(screen.getAllByText('This side did not run the step.')).toHaveLength(1)
    fireEvent.click(screen.getByRole('button', { name: /Quick checks/ }))
    expect(screen.queryByText('This side did not run the step.')).toBeNull()
  })
})

describe('a result that cannot be shown', () => {
  /** A navigation that goes nowhere, to render a screen of its own. */
  const nav: ExperimentNav = {
    list: vi.fn(),
    page: vi.fn(),
    report: vi.fn(),
    tests: vi.fn(),
    result: vi.fn()
  }

  it('says a test that has not finished has no result yet, and one that is not there is not in the experiment', async () => {
    experimentsHub([experimentOf([testOf('t-2')])])
    render(<ResultPage experimentId="e-1" testId="t-2" part={0} nav={nav} />)
    expect(await screen.findByText(/has no result yet/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Dialogue dash after speech' }))
    expect(nav.page).toHaveBeenCalledWith('e-1')
    cleanup()

    render(<ResultPage experimentId="e-1" testId="nope" part={0} nav={nav} />)
    expect(await screen.findByText('This experiment has no such test.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Experiments' }))
    expect(nav.list).toHaveBeenCalled()
  })

  it('shows the reason when the record of the test cannot be read, and leads back to the experiment', async () => {
    const hub = experimentsHub([CLOSED])
    hub.testRecord.mockRejectedValue(new Error('The record is not there.'))
    render(<ResultPage experimentId="e-1" testId="t-1" part={0} nav={nav} />)

    expect(await screen.findByText('The record is not there.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Dialogue dash after speech' }))
    expect(nav.page).toHaveBeenCalledWith('e-1')
  })
})

describe('the problem of an experiment with none', () => {
  it('says the experiment started from no suggestion', async () => {
    experimentsHub([experimentOf([], { problem: null })])
    render(<ProblemView id="e-1" suggestion={false} onBack={vi.fn()} />)

    expect(await screen.findByText('This experiment started from no suggestion.')).toBeTruthy()
  })
})

describe('a result over a thin record', () => {
  /** A navigation that goes nowhere, to render a screen of its own. */
  const nav: ExperimentNav = {
    list: vi.fn(),
    page: vi.fn(),
    report: vi.fn(),
    tests: vi.fn(),
    result: vi.fn()
  }

  it('says a test with no objective only reports what moved, in the table of its parts', async () => {
    const done = doneTest('t-1')
    const part = done.result!.parts[0]!
    const test = {
      ...done,
      watchedSuggestionId: null,
      parts: [done.parts[0]!, { chunkId: 'c-1', part: 1 }],
      result: { ...done.result!, parts: [part, { ...part, part: 1 }] }
    }
    experimentsHub([experimentOf([test])])
    render(<ResultPage experimentId="e-1" testId="t-1" part="all" nav={nav} />)

    expect(await screen.findByText(/had no objective/)).toBeTruthy()
  })

  it('shows empty sides when the record holds nothing of the part, and a test that never recorded its end', async () => {
    const hub = experimentsHub([experimentOf([{ ...doneTest('t-1'), finishedAt: null }])])
    hub.testRecord.mockImplementation(async (testId: string) => ({
      ...replayRecord(testId),
      spans: [],
      suggestions: []
    }))
    window.hub.observability.analysis = vi.fn(async () => ({
      ...recordedDetail(),
      spans: [],
      suggestions: []
    }))
    render(<ResultPage experimentId="e-1" testId="t-1" part={0} nav={nav} />)
    await screen.findByRole('region', { name: 'Verdict' })

    fireEvent.click(screen.getByRole('tab', { name: 'Text' }))
    expect(await screen.findByText(/this replay · 0/)).toBeTruthy()
    fireEvent.click(screen.getByRole('tab', { name: 'Step detail' }))
    expect(await screen.findByText('The record holds no step of this part.')).toBeTruthy()
  })

  it('shows the Datasets screen of the problem, and says why when the analysis cannot be read', async () => {
    const hub = experimentsHub([experimentOf([])])
    window.hub.observability.analysis = vi.fn().mockRejectedValue(new Error('The record is not there.'))
    render(<ProblemView id="e-1" suggestion={false} onBack={vi.fn()} />)

    expect(await screen.findByText('The record is not there.')).toBeTruthy()
    expect(hub.get).toHaveBeenCalled()
  })

  it('lists the tests of an experiment even when the analysis they came from cannot be read', async () => {
    experimentsHub([CLOSED])
    window.hub.observability.analysis = vi.fn().mockRejectedValue(new Error('gone'))
    render(<ExperimentsScreen />)
    await screen.findByRole('table', { name: 'Experiments' })
    fireEvent.click(screen.getByRole('button', { name: 'Open' }))
    fireEvent.click(await screen.findByRole('button', { name: 'All tests of this experiment' }))

    expect(await screen.findByRole('table', { name: 'Tests' })).toBeTruthy()
  })
})
