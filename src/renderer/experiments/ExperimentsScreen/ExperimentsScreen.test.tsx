// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { fakeHub } from '../../fake-hub'
import { formatLocalDay, formatMoment } from '../../metrics/format'
import { POLL_MS } from '../use-poll'
import { ExperimentsScreen } from './ExperimentsScreen'
import { cardOf, doneTest, experimentOf, experimentsHub, testOf } from './experiments-screen.fixtures'

beforeAll(() => {
  // happy-dom cancels Web Animations on unmount and reports it; Fluent skips motion without `animate`.
  Object.defineProperty(Element.prototype, 'animate', { value: undefined, configurable: true })
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

/** The row of the table whose first cell says `name`. */
function row(name: string) {
  return screen.getAllByRole('row').find((entry) => within(entry).queryAllByText(name).length > 0)!
}

/** Shows the list of `experiments` and waits for it. */
async function list(...experiments: Parameters<typeof experimentsHub>[0]) {
  const reads = experimentsHub(experiments)
  render(<ExperimentsScreen />)
  await screen.findByRole('table', { name: 'Experiments' })
  return reads
}

/** Opens the experiment `name` from the list and waits for its three steps, with its tests listed. */
async function open(name: string) {
  fireEvent.click(within(row(name)).getByRole('button', { name: 'Open' }))
  await screen.findByRole('region', { name: 'Step 2: Tests' })
}

describe('ExperimentsScreen: the list', () => {
  it('lists the experiments the agent opened with their state, step, tests run and cost', async () => {
    const closed = experimentOf([doneTest('t-1'), doneTest('t-2')], {
      id: 'e-2',
      name: 'Whole chapter',
      state: 'closed'
    })
    await list(experimentOf([testOf('t-3'), doneTest('t-4')]), closed)

    expect(screen.getByRole('heading', { level: 1, name: 'Experiments' })).toBeTruthy()
    expect(screen.getByText('2 experiments · 1 in progress')).toBeTruthy()
    expect(
      within(row('Dialogue dash after speech'))
        .getAllByRole('cell')
        .map((cell) => cell.textContent)
    ).toEqual([
      'Dialogue dash after speech',
      'In progress',
      '2 of 3 · Tests1 test run · 1 waiting for your OK',
      '1',
      '$0.05',
      'Open'
    ])
    expect(
      within(row('Whole chapter'))
        .getAllByRole('cell')
        .map((cell) => cell.textContent)
    ).toEqual(['Whole chapter', 'Closed', '3 of 3 · Results', '2', '$0.10', 'Open'])
  })

  it('says the agent opens experiments when there is none, with no button to create one', async () => {
    window.hub = fakeHub()
    render(<ExperimentsScreen />)

    expect(await screen.findByText('No experiment yet')).toBeTruthy()
    expect(screen.getByText(/Your agent opens experiments/)).toBeTruthy()
    expect(screen.queryByRole('table')).toBeNull()
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('says why it cannot show the list when the server fails', async () => {
    window.hub = fakeHub({
      experiments: {
        list: async () => {
          throw new Error('The hub server answered 500.')
        }
      }
    })
    render(<ExperimentsScreen />)

    expect(await screen.findByText('The hub server answered 500.')).toBeTruthy()
  })
})

describe('ExperimentsScreen: one experiment', () => {
  it('shows its three steps: the problem in its text, the tests and the results still to come', async () => {
    await list(experimentOf([testOf('t-1')]))
    await open('Dialogue dash after speech')

    expect(screen.getByRole('heading', { level: 1, name: 'Dialogue dash after speech' })).toBeTruthy()
    expect(
      screen.getByText(
        `Started ${formatMoment('2026-12-18T17:31:00.000Z')} · step 2 of 3 · 1 test planned · $0.00 so far`
      )
    ).toBeTruthy()
    const problem = screen.getByRole('region', { name: 'Step 1: The problem' })
    expect(await within(problem).findAllByText('At the moment when')).toHaveLength(2)
    expect(within(problem).getAllByText('When')).toHaveLength(2)
    expect(within(problem).getByText('Rejected')).toBeTruthy()
    expect(
      within(problem).getByText(
        `Part 1 of Chapter notes, ${formatLocalDay('2026-12-17T19:05:01.000Z')} · 2 suggestions in this part: 1 accepted, 1 rejected · s-2`
      )
    ).toBeTruthy()
    expect(within(problem).getByText('Done')).toBeTruthy()
    expect(
      within(screen.getByRole('region', { name: 'Step 2: Tests' })).getByText('Current step')
    ).toBeTruthy()
    const results = screen.getByRole('region', { name: 'Step 3: Results' })
    expect(within(results).getByText('Pending')).toBeTruthy()
    expect(within(results).getByText(/Filled once the first test finishes/)).toBeTruthy()
  })

  it('shows a planned test with what it replays, changes and costs, and the button that starts it', async () => {
    const edits = [{ pass: 'correction', old: 'climbed up the hill', new: 'climbed the hill' }]
    await list(experimentOf([testOf('t-1', { edits })]))
    await open('Dialogue dash after speech')

    const test = screen.getByRole('region', { name: 'Test 1' })
    expect(within(test).getByText('Planned')).toBeTruthy()
    expect(await within(test).findByText(/Replays part 1 of/)).toBeTruthy()
    expect(within(test).getByText('1 change in 1 step')).toBeTruthy()
    expect(within(test).getByText('About $0.40 · 3 model requests')).toBeTruthy()
    expect(within(test).getByRole('button', { name: 'Start test' })).toBeTruthy()
  })

  it('lists every test in its original order on the default List tab, with the List and Canvas tabs and no Open canvas button', async () => {
    await list(experimentOf([doneTest('t-1'), testOf('t-2')]))
    await open('Dialogue dash after speech')
    const step = within(screen.getByRole('region', { name: 'Step 2: Tests' }))

    const done = screen.getByRole('region', { name: 'Test 1' })
    const planned = screen.getByRole('region', { name: 'Test 2' })
    expect(within(done).getByText('Done')).toBeTruthy()
    expect(within(planned).getByText('Planned')).toBeTruthy()
    expect(done.compareDocumentPosition(planned) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(screen.queryByRole('button', { name: /Show all tests|Hide all tests/ })).toBeNull()

    expect(step.getByRole('tab', { name: 'List', selected: true })).toBeTruthy()
    expect(step.getByRole('tab', { name: 'Canvas', selected: false })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Open canvas' })).toBeNull()
    expect(screen.queryByRole('region', { name: 'Canvas' })).toBeNull()
  })

  it('starts a planned test with one call to the bridge, however often the button is pressed, and then shows it running', async () => {
    const { startTest, get } = await list(experimentOf([testOf('t-1')]))
    await open('Dialogue dash after speech')
    const start = within(screen.getByRole('region', { name: 'Test 1' })).getByRole('button', {
      name: 'Start test'
    })

    fireEvent.click(start)
    fireEvent.click(start)

    // The test stays in its own card, which says it is starting and then that it runs.
    await within(screen.getByRole('region', { name: 'Test 1' })).findByText(/Running now/)
    expect(startTest).toHaveBeenCalledOnce()
    expect(startTest).toHaveBeenCalledWith('t-1')
    expect(get.mock.calls.length).toBeGreaterThan(1)
    expect(screen.queryByRole('button', { name: /Start test|Starting/ })).toBeNull()
  })

  it('keeps a started test in the same card, saying it is starting, then running, then how it ended', async () => {
    // Only the interval is faked, so the screen's own waiting for the server runs on the real clock.
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] })
    const { stored } = await list(experimentOf([testOf('t-1')]))
    await open('Dialogue dash after speech')
    const first = screen.getByRole('region', { name: 'Test 1' })

    fireEvent.click(within(first).getByRole('button', { name: 'Start test' }))
    expect(within(first).getByRole('button', { name: 'Starting…' })).toBeTruthy()
    await within(first).findByText(/Running now/)
    expect(screen.getByRole('region', { name: 'Test 1' })).toBe(first)

    stored[0]!.tests[0] = doneTest('t-1')
    await act(async () => void (await vi.advanceTimersByTimeAsync(POLL_MS)))

    expect(await within(first).findByText('Spent $0.05 · 400 tokens · 2 requests')).toBeTruthy()
    expect(within(first).getByText('Done')).toBeTruthy()
    expect(screen.getByRole('region', { name: 'Test 1' })).toBe(first)
  })

  it('shows the error of a failed test in the same card it was planned in', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] })
    const { stored } = await list(experimentOf([testOf('t-1')]))
    await open('Dialogue dash after speech')
    const first = screen.getByRole('region', { name: 'Test 1' })

    fireEvent.click(within(first).getByRole('button', { name: 'Start test' }))
    await within(first).findByText(/Running now/)

    stored[0]!.tests[0] = testOf('t-1', { state: 'failed', error: 'The model request failed: 429.' })
    await act(async () => void (await vi.advanceTimersByTimeAsync(POLL_MS)))

    expect(await within(first).findByText('The model request failed: 429.')).toBeTruthy()
    expect(within(first).getByText('Failed')).toBeTruthy()
    expect(within(first).getByText(/A failed test is not run again/)).toBeTruthy()
    expect(within(first).queryByRole('button', { name: 'Start test' })).toBeNull()
    expect(screen.getByRole('region', { name: 'Test 1' })).toBe(first)
  })

  it('says why the server refused to start a test, and lets the author try again', async () => {
    const { startTest } = await list(experimentOf([testOf('t-1')]))
    startTest.mockRejectedValueOnce(new Error('The hub server could not be reached (ECONNREFUSED).'))
    await open('Dialogue dash after speech')

    fireEvent.click(screen.getByRole('button', { name: 'Start test' }))

    expect(await screen.findByText('The hub server could not be reached (ECONNREFUSED).')).toBeTruthy()
    await waitFor(() =>
      expect((screen.getByRole('button', { name: 'Start test' }) as HTMLButtonElement).disabled).toBe(false)
    )
  })

  it('reads a running test again every few seconds, shows how it ended and stops asking once the page is gone', async () => {
    // Only the interval is faked, so the screen's own waiting for the server runs on the real clock.
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] })
    const { stored, get } = await list(experimentOf([testOf('t-1', { state: 'running' })]))
    await open('Dialogue dash after speech')
    expect(within(screen.getByRole('region', { name: 'Test 1' })).getByText(/Running now/)).toBeTruthy()
    const before = get.mock.calls.length

    stored[0]!.tests[0] = doneTest('t-1')
    await act(async () => void (await vi.advanceTimersByTimeAsync(POLL_MS)))

    expect(get.mock.calls.length).toBeGreaterThan(before)
    expect(await screen.findByText('Spent $0.05 · 400 tokens · 2 requests')).toBeTruthy()
    const calls = get.mock.calls.length
    cleanup()
    await act(async () => void (await vi.advanceTimersByTimeAsync(POLL_MS * 3)))
    expect(get.mock.calls.length).toBe(calls)
  })

  it('shows only the real spend on a finished test, and the estimate while nothing is spent yet', async () => {
    await list(
      experimentOf([
        doneTest('t-1'),
        testOf('t-2'),
        testOf('t-3', { state: 'running' }),
        testOf('t-4', { state: 'failed', error: 'The model request failed: 400.' }),
        testOf('t-5', { state: 'done' })
      ])
    )
    await open('Dialogue dash after speech')

    const done = within(screen.getByRole('region', { name: 'Test 1' }))
    expect(done.getByText('Spent $0.05 · 400 tokens · 2 requests')).toBeTruthy()
    expect(done.queryByText(/^About \$/)).toBeNull()

    const planned = within(screen.getByRole('region', { name: 'Test 2' }))
    expect(planned.getByText('About $0.40 · 3 model requests')).toBeTruthy()

    const running = within(screen.getByRole('region', { name: 'Test 3' }))
    expect(running.getByText('About $0.40 · 3 model requests')).toBeTruthy()

    const failed = within(screen.getByRole('region', { name: 'Test 4' }))
    expect(failed.getByText('The model request failed: 400.')).toBeTruthy()
    expect(failed.getByText('About $0.40 · 3 model requests')).toBeTruthy()
    expect(failed.queryByText(/^Spent /)).toBeNull()

    const unsettled = within(screen.getByRole('region', { name: 'Test 5' }))
    expect(unsettled.getByText('About $0.40 · 3 model requests')).toBeTruthy()
    expect(unsettled.queryByText(/^Spent /)).toBeNull()
  })

  it('shows the counts of a finished test as the service stores them', async () => {
    await list(experimentOf([doneTest('t-1')]))
    await open('Dialogue dash after speech')

    const test = within(screen.getByRole('region', { name: 'Test 1' }))
    expect(test.getByText('Done')).toBeTruthy()
    const facts = Object.fromEntries(
      test.getAllByRole('term').map((term) => [term.textContent, term.nextElementSibling?.textContent])
    )
    expect(facts).toMatchObject({
      'Accepted, no longer made': '1 of 3',
      'Rejected, made again': '0 of 2',
      'Same replacement': '2 of 2 accepted still made',
      Suggestions: '5 before · 4 now',
      'New suggestions': '1',
      'The failing suggestion': 'Not made again',
      'Against the unchanged prompt': 'Normal: no more lost than the unchanged prompt loses by itself',
      'From today': "The record did not keep your correction instructions, so today's was used"
    })
    expect(test.queryByRole('button', { name: 'Start test' })).toBeNull()
  })

  it('names each part above its counts when a finished test replayed more than one', async () => {
    const two = doneTest('t-1')
    const second = { ...two.result!.parts[0]!, part: 1 }
    two.parts = [...two.parts, { chunkId: 'c-1', part: 1 }]
    two.result = { ...two.result!, parts: [...two.result!.parts, second] }
    await list(experimentOf([two]))
    await open('Dialogue dash after speech')

    const test = within(screen.getByRole('region', { name: 'Test 1' }))
    expect(test.getAllByText('part 1 of chunk c-1').length).toBeGreaterThan(0)
    expect(test.getAllByText('part 2 of chunk c-1').length).toBeGreaterThan(0)
    expect(test.getAllByText('Accepted, no longer made')).toHaveLength(2)
  })

  it('shows why a failed test failed and that it is not run again', async () => {
    await list(experimentOf([testOf('t-1', { state: 'failed', error: 'The model request failed: 400.' })]))
    await open('Dialogue dash after speech')

    const test = within(screen.getByRole('region', { name: 'Test 1' }))
    expect(test.getByText('Failed')).toBeTruthy()
    expect(test.getByText('The model request failed: 400.')).toBeTruthy()
    expect(test.getByText(/A failed test is not run again/)).toBeTruthy()
    expect(test.queryByRole('button', { name: 'Start test' })).toBeNull()
  })

  it('says that no test was planned yet, and shows a closed experiment as done with its total', async () => {
    await list(
      experimentOf([], { id: 'e-3', name: 'Empty one' }),
      experimentOf([doneTest('t-1')], { id: 'e-4', name: 'Settled', state: 'closed' })
    )
    await open('Empty one')
    expect(screen.getByText('Waiting for your agent')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Experiments' }))
    await screen.findByRole('table', { name: 'Experiments' })

    await open('Settled')

    expect(within(screen.getByRole('region', { name: 'Step 3: Results' })).getByText('Done')).toBeTruthy()
    expect(screen.getByText(/Nothing was recorded as kept/)).toBeTruthy()
    expect(screen.getByText(/1 test run · \$0\.05 in total/)).toBeTruthy()
  })

  it('waits for the agent in step 2 with the message to copy in the list’s place, while it has no tests and its canvas no cards', async () => {
    const writeText = vi.fn(async () => undefined)
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    await list(experimentOf([], { id: 'e-3', name: 'Empty one' }))
    await open('Empty one')

    const tests = within(screen.getByRole('region', { name: 'Step 2: Tests' }))
    expect(tests.queryByRole('region', { name: /^Test / })).toBeNull()
    expect(tests.queryByRole('img', { name: 'The canvas in small' })).toBeNull()
    expect(tests.getByText('Waiting for your agent')).toBeTruthy()
    expect(
      tests.getByText(
        'Tell your agent to work on this experiment. It reads the problem in step 1, then plans tests and places its cards on the canvas. Nothing runs until you start a test here.'
      )
    ).toBeTruthy()
    expect(tests.getByText('Work on the experiment "Empty one" in Stylistic Hub.')).toBeTruthy()
    expect(tests.queryByRole('button', { name: 'Open canvas' })).toBeNull()
    expect(tests.getByRole('tab', { name: 'Canvas' })).toBeTruthy()
    fireEvent.click(tests.getByRole('button', { name: 'Copy message for your agent' }))

    await waitFor(() =>
      expect(writeText).toHaveBeenCalledWith('Work on the experiment "Empty one" in Stylistic Hub.')
    )
    expect(await tests.findByRole('button', { name: 'Copied' })).toBeTruthy()
  })

  it('says it started from no suggestion when the experiment has none', async () => {
    await list(experimentOf([], { problem: null }))
    await open('Dialogue dash after speech')

    expect(
      screen.getByText('The agent opened this experiment without a suggestion to start from.')
    ).toBeTruthy()
  })

  it('says when the record no longer holds the suggestion, and why a read failed', async () => {
    await list(
      experimentOf([], { problem: { suggestionId: 'gone', analysisId: 'an-1', chunkId: 'c-1', part: 0 } })
    )
    await open('Dialogue dash after speech')
    expect(await screen.findByText('The record no longer holds this suggestion.')).toBeTruthy()
    cleanup()

    await list(
      experimentOf([], { problem: { suggestionId: 's-2', analysisId: 'nope', chunkId: 'c-1', part: 0 } })
    )
    await open('Dialogue dash after speech')
    expect(await screen.findByText('Nothing was recorded for this analysis.')).toBeTruthy()
  })

  it('leads back to the list, and shows the same experiment when it is opened again', async () => {
    await list(experimentOf([doneTest('t-1')]))
    await open('Dialogue dash after speech')
    const first = screen.getByRole('region', { name: 'Test 1' }).textContent

    fireEvent.click(screen.getByRole('button', { name: 'Experiments' }))
    await screen.findByRole('table', { name: 'Experiments' })
    await open('Dialogue dash after speech')

    expect(screen.getByRole('region', { name: 'Test 1' }).textContent).toBe(first)
  })

  it('says why an experiment cannot be shown when the server refuses it', async () => {
    const { get } = await list(experimentOf([]))
    get.mockRejectedValueOnce(new Error('No experiment e-1.'))
    fireEvent.click(within(row('Dialogue dash after speech')).getByRole('button', { name: 'Open' }))

    expect(await screen.findByText('No experiment e-1.')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Experiments' })).toBeTruthy()
  })

  /** A Conclusion card the agent placed on the canvas of the invented experiment. */
  const conclusion = [
    cardOf('c-end', {
      kind: 'conclusion',
      data: { headline: 'Kept: today’s prompt', text: 'The failure did not repeat.', testIds: ['t-1'] }
    })
  ]

  /** Shows the hub with these cards and opens its one experiment, returning the Results step. */
  async function openResults(
    experiment: ReturnType<typeof experimentOf>,
    cards: Parameters<typeof experimentsHub>[1] = []
  ) {
    experimentsHub([experiment], cards)
    render(<ExperimentsScreen />)
    await screen.findByRole('table', { name: 'Experiments' })
    fireEvent.click(screen.getByRole('button', { name: 'Open' }))
    await screen.findByRole('region', { name: 'Step 2: Tests' })
    return within(screen.getByRole('region', { name: 'Step 3: Results' }))
  }

  it('says Results are available, not done, while open and describes a missing outcome without agent or canvas wording', async () => {
    const results = await openResults(experimentOf([doneTest('t-1')]))

    expect(await results.findByText('Results available')).toBeTruthy()
    expect(results.queryByText('Done')).toBeNull()
    const outcome = within(await results.findByRole('region', { name: 'Outcome' }))
    expect(outcome.getByText('Nothing was recorded as kept.')).toBeTruthy()
    expect(outcome.getByText('The numbers below come from the saved tests.')).toBeTruthy()
    expect(outcome.queryByText(/Sentence written by your agent/)).toBeNull()
    expect(outcome.queryByText(/canvas|Conclusion card/i)).toBeNull()
  })

  it('says Results are available while open and keeps what the agent wrote as the outcome sentence', async () => {
    const results = await openResults(experimentOf([doneTest('t-1')]), conclusion)

    expect(await results.findByText('Results available')).toBeTruthy()
    expect(results.queryByText('Done')).toBeNull()
    const outcome = within(await results.findByRole('region', { name: 'Outcome' }))
    expect(outcome.getByText('Kept: today’s prompt. The failure did not repeat.')).toBeTruthy()
    expect(
      outcome.getByText('Sentence written by your agent. The numbers below come from the saved tests.')
    ).toBeTruthy()
    expect(outcome.queryByText('Nothing was recorded as kept.')).toBeNull()
  })

  it('says Done once closed and keeps the agent’s outcome sentence', async () => {
    const results = await openResults(experimentOf([doneTest('t-1')], { state: 'closed' }), conclusion)

    expect(await results.findByText('Done')).toBeTruthy()
    expect(results.queryByText('Results available')).toBeNull()
    const outcome = within(await results.findByRole('region', { name: 'Outcome' }))
    expect(outcome.getByText('Kept: today’s prompt. The failure did not repeat.')).toBeTruthy()
    expect(
      outcome.getByText('Sentence written by your agent. The numbers below come from the saved tests.')
    ).toBeTruthy()
  })
})
