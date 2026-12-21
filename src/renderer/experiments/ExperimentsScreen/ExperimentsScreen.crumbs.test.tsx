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

/** Opens the closed experiment and goes into the result of its test from its results step. */
async function openResult() {
  const hub = experimentsHub([CLOSED])
  render(<ExperimentsScreen />)
  await screen.findByRole('table', { name: 'Experiments' })
  fireEvent.click(screen.getByRole('button', { name: 'Open' }))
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

  it('lead from the results and from the list of tests back to the experiment, and from a result to the list', async () => {
    await openResult()
    fireEvent.click(crumb('Experiments'))
    expect(await screen.findByRole('table', { name: 'Experiments' })).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Open' }))
    fireEvent.click(await screen.findByRole('button', { name: 'All tests of this experiment' }))
    await screen.findByRole('table', { name: 'Tests' })
    fireEvent.click(crumb('Dialogue dash after speech'))
    expect(await screen.findByRole('region', { name: 'Step 3: Results' })).toBeTruthy()
    expect(await screen.findByRole('region', { name: 'Outcome' })).toBeTruthy()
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
  it('says the replay holds no step of the part, never passing the recorded analysis off as it, and keeps the recorded analysis one tab away', async () => {
    const hub = experimentsHub([CLOSED])
    hub.testRecord.mockImplementation(async (testId: string) => ({
      ...replayRecord(testId),
      spans: [],
      suggestions: []
    }))
    const recorded = recordedDetail()
    const correction = recorded.spans.find(({ step, part }) => step === 'correction' && part === 0)!
    window.hub.observability.analysis = vi.fn(async () => ({
      ...recorded,
      spans: [
        ...recorded.spans,
        { ...correction, id: 'other-chunk-fix', chunkId: 'c-2', promptVersion: 'c2c2c2c' }
      ]
    }))
    render(<ExperimentsScreen />)
    await screen.findByRole('table', { name: 'Experiments' })
    fireEvent.click(screen.getByRole('button', { name: 'Open' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Test 1' }))
    await screen.findByRole('region', { name: 'Verdict' })
    fireEvent.click(screen.getByRole('tab', { name: 'Step detail' }))

    expect(await screen.findByText('This replay recorded no steps of this part.')).toBeTruthy()
    expect(screen.queryByRole('region', { name: 'Selected step' })).toBeNull()
    expect(screen.queryByRole('button', { name: /Correction/ })).toBeNull()

    fireEvent.click(screen.getByRole('tab', { name: 'Recorded' }))
    expect(await screen.findAllByRole('button', { name: /^Correction/ })).toHaveLength(1)
    fireEvent.click(screen.getByRole('button', { name: /^Correction/ }))
    const selected = within(screen.getByRole('region', { name: 'Selected step' }))
    expect(selected.getByRole('heading', { level: 2 }).textContent).toBe('Correction')
    expect(selected.getByText('correction · a1b2c3d')).toBeTruthy()
    expect(selected.queryByText('correction · c2c2c2c')).toBeNull()
  })

  it('shows the replay of the part in the shared Metrics steps inspector, with a step’s details, input, output and suggestions', async () => {
    const hub = await openResult()
    fireEvent.click(screen.getByRole('tab', { name: 'Step detail' }))

    const timeline = within(await screen.findByRole('region', { name: 'Steps' }))
    expect(timeline.getAllByTestId('row').map((row) => row.querySelector('span')?.textContent)).toEqual([
      'Analysis',
      'Part 1',
      'Load profile',
      'Static check',
      'Correction',
      'Save'
    ])
    const firstStep = within(screen.getByRole('region', { name: 'Selected step' }))
    expect(firstStep.getByRole('heading', { level: 2 }).textContent).toBe('Load profile')

    fireEvent.click(screen.getByRole('button', { name: /^Correction/ }))
    const selected = () => within(screen.getByRole('region', { name: 'Selected step' }))
    expect(selected().getByRole('heading', { level: 2 }).textContent).toBe('Correction')
    expect(selected().getByText('Part 1 · model call')).toBeTruthy()
    const detailOf = (name: string) =>
      selected()
        .getAllByRole('term')
        .find((term) => term.textContent === name)?.nextElementSibling?.textContent
    expect(detailOf('Prompt version')).toBe('correction · e5f6a7b')
    expect(detailOf('Prompt version')).not.toContain('a1b2c3d')

    fireEvent.click(selected().getByRole('tab', { name: 'Input' }))
    expect(selected().getByText('System prompt')).toBeTruthy()
    expect(selected().getByText('You are a careful copy editor.')).toBeTruthy()
    expect(selected().getByText('Static check findings')).toBeTruthy()
    expect(selected().getByText('Text of the part')).toBeTruthy()
    expect(selected().getByText(/The rain began before dawn/)).toBeTruthy()

    fireEvent.click(selected().getByRole('tab', { name: 'Output' }))
    expect(selected().getByText('Answer')).toBeTruthy()
    expect(screen.getByRole('region', { name: 'Selected step' }).querySelector('pre')?.textContent).toContain(
      '"original": "climbed up the hill"'
    )

    fireEvent.click(selected().getByRole('tab', { name: 'Suggestions' }))
    expect(
      selected()
        .getAllByRole('listitem')
        .map((card) => card.textContent)
    ).toEqual([
      'No casePendingclimbed up the hill → climbed the hillUp is already in the verb.',
      'No casePendingbegan before dawn → began at dawnShorter.'
    ])
    expect(screen.queryByRole('region', { name: 'Recorded' })).toBeNull()
    expect(screen.queryByRole('region', { name: 'Now' })).toBeNull()
    expect(screen.queryByText('Ran: prompt changed')).toBeNull()
    expect(screen.queryByRole('button', { name: /^3\. Correction/ })).toBeNull()
    expect(hub.testRecord).toHaveBeenCalledWith('t-1')
  })

  it('switches the same shared inspector to the recorded analysis, with only the part’s own recorded steps', async () => {
    await openResult()
    fireEvent.click(screen.getByRole('tab', { name: 'Step detail' }))
    await screen.findByRole('region', { name: 'Steps' })

    fireEvent.click(screen.getByRole('tab', { name: 'Recorded' }))

    expect(screen.getAllByRole('region', { name: 'Steps' })).toHaveLength(1)
    expect(
      within(screen.getByRole('region', { name: 'Selected step' })).getByRole('heading', { level: 2 })
        .textContent
    ).toBe('Load profile')
    expect(within(screen.getByRole('region', { name: 'Steps' })).queryByText('Part 2')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: /^Correction/ }))
    const selected = () => within(screen.getByRole('region', { name: 'Selected step' }))
    expect(selected().getByText('correction · a1b2c3d')).toBeTruthy()
    fireEvent.click(selected().getByRole('tab', { name: 'Suggestions' }))
    expect(
      selected()
        .getAllByRole('listitem')
        .map((card) => card.textContent)
    ).toEqual([
      'No caseAcceptedclimbed up the hill → climbed the hillUp is already in the verb.',
      'No caseRejectedAt the moment when → WhenA shorter form.'
    ])
  })
})

describe('a result that cannot be shown', () => {
  /** A navigation that goes nowhere, to render a screen of its own. */
  const nav: ExperimentNav = {
    list: vi.fn(),
    page: vi.fn(),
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

  it('shows empty records honestly when the record holds nothing of the part, and a test that never recorded its end', async () => {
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
    expect(await screen.findByText('This replay recorded no steps of this part.')).toBeTruthy()
    fireEvent.click(screen.getByRole('tab', { name: 'Recorded' }))
    expect(await screen.findByText('The recorded analysis holds no steps of this part.')).toBeTruthy()
    expect(screen.queryByRole('region', { name: 'Selected step' })).toBeNull()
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
