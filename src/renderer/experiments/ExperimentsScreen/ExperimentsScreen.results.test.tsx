// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { formatLocalDay } from '../../metrics/format'
import { ExperimentsScreen } from './ExperimentsScreen'
import {
  cardOf,
  doneTest,
  experimentOf,
  experimentsHub,
  spanDoneTest,
  spanTestOf,
  testOf
} from './experiments-screen.fixtures'

beforeAll(() => {
  // happy-dom cancels Web Animations on unmount and reports it; Fluent skips motion without `animate`.
  Object.defineProperty(Element.prototype, 'animate', { value: undefined, configurable: true })
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

/** The cards a finished experiment leaves on its canvas: what was kept and what was required. */
const CARDS = [
  cardOf('c-req', {
    kind: 'requirements',
    data: {
      items: [
        { text: 'No lowercase after a dash', met: true },
        { text: 'Lose nothing beyond normal', met: false },
        { text: 'Stay under $0.15 per part' }
      ]
    }
  }),
  cardOf('c-end', {
    kind: 'conclusion',
    data: { headline: 'Kept: today’s prompt', text: 'The failure did not repeat.', testIds: ['t-1'] }
  })
]

/** A closed experiment with one finished test and a second one that failed. */
const CLOSED = experimentOf([doneTest('t-1'), testOf('t-2', { state: 'failed', error: 'Rate limited.' })], {
  state: 'closed'
})

/** Opens the experiment of the list, closed with its cards, at its page. */
async function openClosed(experiments = [CLOSED], cards = CARDS) {
  const hub = experimentsHub(experiments, cards)
  render(<ExperimentsScreen />)
  await screen.findByRole('table', { name: 'Experiments' })
  fireEvent.click(screen.getByRole('button', { name: 'Open' }))
  await screen.findByRole('region', { name: 'Step 3: Results' })
  return hub
}

/** Waits for the results sections of the experiment page, which a finished test fills. */
async function showResults() {
  await screen.findByRole('region', { name: 'Outcome' })
}

/** Opens the result of the finished test from the results step, and waits for its verdict. */
async function openResult() {
  await showResults()
  fireEvent.click(screen.getByRole('button', { name: 'Test 1' }))
  await screen.findByRole('region', { name: 'Verdict' })
}

describe('the list of a closed experiment', () => {
  it('says what it kept, with the word Kept once, and nothing for an open one', async () => {
    experimentsHub(
      [CLOSED, experimentOf([], { id: 'e-2', name: 'Still open' })],
      [
        ...CARDS,
        {
          ...cardOf('c-open', { kind: 'conclusion', data: { headline: 'Not yet', text: 't', testIds: [] } }),
          experimentId: 'e-2'
        }
      ]
    )
    render(<ExperimentsScreen />)
    await screen.findByRole('table', { name: 'Experiments' })

    expect(screen.getByText('Kept: today’s prompt')).toBeTruthy()
    expect(screen.queryByText(/Kept: Kept/)).toBeNull()
    expect(screen.getAllByText(/Kept:/)).toHaveLength(1)
  })
})

describe('the results step of a closed experiment', () => {
  it('shows what was kept with the way into every test and no separate report gate', async () => {
    await openClosed()

    const results = within(screen.getByRole('region', { name: 'Step 3: Results' }))
    expect(await results.findByText('Kept: today’s prompt. The failure did not repeat.')).toBeTruthy()
    expect(results.queryByRole('button', { name: 'Open report' })).toBeNull()
    expect(results.getByRole('button', { name: 'All tests of this experiment' })).toBeTruthy()
  })

  it('keeps saying the results are filled from the first finished test while none has finished', async () => {
    await openClosed([experimentOf([testOf('t-1')])], [])

    const results = within(screen.getByRole('region', { name: 'Step 3: Results' }))
    expect(results.getByText('Pending')).toBeTruthy()
    expect(results.getByText(/Filled once the first test finishes/)).toBeTruthy()
    expect(results.queryByRole('button', { name: 'Open report' })).toBeNull()
  })
})

describe('the results of an experiment still open', () => {
  /** Opens the experiment of the list at its page and waits for its three steps. */
  async function openExperiment(experiments = [experimentOf([doneTest('t-1')])], cards = CARDS) {
    const hub = experimentsHub(experiments, cards)
    render(<ExperimentsScreen />)
    await screen.findByRole('table', { name: 'Experiments' })
    fireEvent.click(screen.getByRole('button', { name: 'Open' }))
    await screen.findByRole('region', { name: 'Step 2: Tests' })
    return hub
  }

  it('shows the outcome, the requirements and every test from the first finished test, and opens its result before closing', async () => {
    await openExperiment([experimentOf([doneTest('t-1'), testOf('t-2')])])

    const results = within(screen.getByRole('region', { name: 'Step 3: Results' }))
    expect(await results.findByText('Kept: today’s prompt. The failure did not repeat.')).toBeTruthy()
    const requirements = within(results.getByRole('table', { name: 'Requirements' }))
    const requirement = (text: string) => within(requirements.getByText(text).closest('tr')!)
    expect(requirement('No lowercase after a dash').getByText('Met')).toBeTruthy()
    expect(requirement('Lose nothing beyond normal').getByText('Not met')).toBeTruthy()
    expect(requirement('Stay under $0.15 per part').getByText('Not measured')).toBeTruthy()
    const tests = within(results.getByRole('table', { name: 'Tests of this session' }))
    const [done, planned] = tests.getAllByRole('row').slice(1)
    expect(
      within(done!)
        .getAllByRole('cell')
        .map((cell) => cell.textContent)
    ).toEqual([
      'Test 1',
      expect.stringContaining('Correction prompt, 1 edit'),
      'Did not repeat',
      expect.stringContaining('1 of 3'),
      '4',
      '$0.05'
    ])
    expect(within(planned!).queryByRole('button', { name: 'Test 2' })).toBeNull()
    expect(results.queryByRole('button', { name: 'Open report' })).toBeNull()

    fireEvent.click(tests.getByRole('button', { name: 'Test 1' }))

    expect(await screen.findByRole('region', { name: 'Verdict' })).toBeTruthy()
    expect(screen.getByRole('heading', { level: 1, name: /^Test of .*, part 1$/ })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Dialogue dash after speech' }))
    expect(await screen.findByRole('region', { name: 'Step 3: Results' })).toBeTruthy()
    expect(await screen.findByText('Kept: today’s prompt. The failure did not repeat.')).toBeTruthy()
  })

  it('keeps saying the results are filled from the first finished test while none has finished', async () => {
    await openExperiment([experimentOf([testOf('t-1')])], [])

    const results = within(screen.getByRole('region', { name: 'Step 3: Results' }))
    expect(results.getByText('Pending')).toBeTruthy()
    expect(
      results.getByText(
        'Filled once the first test finishes: what was kept, each requirement with its result and every test with its numbers.'
      )
    ).toBeTruthy()
    expect(results.queryByRole('region', { name: 'Outcome' })).toBeNull()
    expect(results.queryByRole('table')).toBeNull()
    expect(results.getByRole('button', { name: 'Finish session' })).toBeTruthy()
  })

  it('says nothing was recorded as kept while no Conclusion card is on the canvas, keeping the finished test', async () => {
    await openExperiment([experimentOf([doneTest('t-1')])], [])

    const results = within(screen.getByRole('region', { name: 'Step 3: Results' }))
    expect(await results.findByText(/Nothing was recorded as kept/)).toBeTruthy()
    expect(results.queryByRole('table', { name: 'Requirements' })).toBeNull()
    expect(results.getByRole('table', { name: 'Tests of this session' })).toBeTruthy()
  })

  it('closes from the results step and stays there with the same results, showing the experiment closed', async () => {
    const hub = await openExperiment()
    await screen.findByText('Kept: today’s prompt. The failure did not repeat.')
    const results = () => within(screen.getByRole('region', { name: 'Step 3: Results' }))
    const before = results().getByRole('table', { name: 'Tests of this session' }).textContent
    let release!: () => void
    const closing = new Promise<void>((resolve) => {
      release = resolve
    })
    const close = hub.close.getMockImplementation()!
    hub.close.mockImplementationOnce(async (id: string) => {
      await closing
      return close(id)
    })

    fireEvent.click(results().getByRole('button', { name: 'Finish session' }))

    expect((results().getByRole('button', { name: 'Finish session' }) as HTMLButtonElement).disabled).toBe(
      true
    )
    expect(results().getByRole('table', { name: 'Tests of this session' }).textContent).toBe(before)
    release()
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Finish session' })).toBeNull())

    expect(hub.close).toHaveBeenCalledWith('e-1')
    expect(hub.stored[0]?.state).toBe('closed')
    expect(screen.getByRole('heading', { level: 1, name: 'Dialogue dash after speech' })).toBeTruthy()
    expect(screen.getByRole('region', { name: 'Step 2: Tests' })).toBeTruthy()
    expect(results().getByText('Done')).toBeTruthy()
    expect(results().getByText('Kept: today’s prompt. The failure did not repeat.')).toBeTruthy()
    expect(results().getByRole('table', { name: 'Tests of this session' }).textContent).toBe(before)
    expect(screen.queryByRole('region', { name: 'Canvas' })).toBeNull()
    expect(screen.queryByRole('heading', { name: 'Final report' })).toBeNull()
  })

  it('keeps the results and says why when the hub refuses to close, and lets the author try again', async () => {
    const hub = await openExperiment()
    await screen.findByText('Kept: today’s prompt. The failure did not repeat.')
    const results = () => within(screen.getByRole('region', { name: 'Step 3: Results' }))
    const before = results().getByRole('table', { name: 'Tests of this session' }).textContent
    hub.close.mockRejectedValueOnce(new Error('Experiment e-1 is already closed.'))

    fireEvent.click(results().getByRole('button', { name: 'Finish session' }))

    expect(await screen.findByText('Experiment e-1 is already closed.')).toBeTruthy()
    expect(results().getByText('Kept: today’s prompt. The failure did not repeat.')).toBeTruthy()
    expect(results().getByRole('table', { name: 'Tests of this session' }).textContent).toBe(before)
    expect(hub.stored[0]?.state).toBe('open')
    const again = results().getByRole('button', { name: 'Finish session' }) as HTMLButtonElement
    expect(again.disabled).toBe(false)

    fireEvent.click(again)
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Finish session' })).toBeNull())
    expect(hub.stored[0]?.state).toBe('closed')
  })
})

describe('the problem step', () => {
  it('opens the recorded analysis, and the screen of the suggestion, from its own buttons, and comes back', async () => {
    await openClosed()
    const problem = screen.getByRole('region', { name: 'Step 1: The problem' })
    await within(problem).findByText('Reason the model gave')

    fireEvent.click(within(problem).getByRole('button', { name: 'Open the part' }))
    expect(await screen.findByText('Selected suggestion')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Dialogue dash after speech' }))
    await screen.findByRole('region', { name: 'Step 1: The problem' })

    const back = screen.getByRole('region', { name: 'Step 1: The problem' })
    fireEvent.click(await within(back).findByRole('button', { name: 'Why it was suggested' }))
    expect(await screen.findByRole('heading', { name: 'Why it was suggested' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Dialogue dash after speech' })).toBeTruthy()
  })
})

describe('the results sections', () => {
  it('shows what was kept, each requirement with its result and every test with its numbers', async () => {
    await openClosed()
    await showResults()

    expect(screen.getByRole('heading', { level: 1, name: 'Dialogue dash after speech' })).toBeTruthy()
    const outcome = within(screen.getByRole('region', { name: 'Outcome' }))
    expect(await outcome.findByText('Kept: today’s prompt. The failure did not repeat.')).toBeTruthy()
    const requirements = within(screen.getByRole('table', { name: 'Requirements' }))
    expect(
      within(requirements.getByText('No lowercase after a dash').closest('tr')!).getByText('Met')
    ).toBeTruthy()
    expect(
      within(requirements.getByText('Lose nothing beyond normal').closest('tr')!).getByText('Not met')
    ).toBeTruthy()
    expect(
      within(requirements.getByText('Stay under $0.15 per part').closest('tr')!).getByText('Not measured')
    ).toBeTruthy()
    const tests = screen.getByRole('table', { name: 'Tests of this session' })
    const [done, failed] = within(tests).getAllByRole('row').slice(1)
    expect(
      within(done!)
        .getAllByRole('cell')
        .map((cell) => cell.textContent)
    ).toEqual([
      'Test 1',
      expect.stringContaining('Correction prompt, 1 edit'),
      'Did not repeat',
      expect.stringContaining('1 of 3'),
      '4',
      '$0.05'
    ])
    expect(within(failed!).getByText('failed')).toBeTruthy()
    expect(within(failed!).queryByRole('button', { name: 'Test 2' })).toBeNull()
  })

  it('says nothing was kept, and leaves out the requirements, when the canvas holds neither card', async () => {
    await openClosed([CLOSED], [])
    await showResults()

    expect(screen.getByText(/Nothing was recorded as kept/)).toBeTruthy()
    expect(screen.queryByRole('table', { name: 'Requirements' })).toBeNull()
  })

  it('leads into the list of every test, with the verdict of each and the button that opens its result', async () => {
    await openClosed()
    await showResults()

    fireEvent.click(screen.getByRole('button', { name: 'All tests of this experiment' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Tests of this experiment' })).toBeTruthy()
    const rows = within(screen.getByRole('table', { name: 'Tests' }))
      .getAllByRole('row')
      .slice(1)
    expect(rows).toHaveLength(2)
    const [failed, done] = rows
    expect(within(failed!).getByText('Failed')).toBeTruthy()
    expect(within(done!).getByText('Chapter notes')).toBeTruthy()
    expect(within(done!).getByText('The failure did not repeat; no clear damage in the rest.')).toBeTruthy()
    fireEvent.click(within(done!).getByRole('button', { name: 'Open' }))
    expect(await screen.findByRole('region', { name: 'Verdict' })).toBeTruthy()
  })
})

describe('the result of one part', () => {
  it('opens with the verdict, the watched point before and now, the counts and the new suggestions', async () => {
    await openClosed()
    await openResult()

    expect(screen.getByRole('heading', { level: 1, name: /^Test of .*, part 1$/ })).toBeTruthy()
    const verdict = within(screen.getByRole('region', { name: 'Verdict' }))
    expect(verdict.getByText('The failure did not repeat; no clear damage in the rest.')).toBeTruthy()
    expect(verdict.getByText('No suggestion')).toBeTruthy()
    expect(verdict.getByText('Now matches what you expect')).toBeTruthy()
    const moved = within(screen.getByRole('table', { name: 'What moved in the rest of this part' }))
    const cells = (name: string) =>
      within(moved.getByText(name).closest('tr')!)
        .getAllByRole('cell')
        .map((cell) => cell.textContent)
    expect(cells('Accepted and lost')[1]).toBe('1 of 3')
    expect(cells('Accepted and lost')[2]).toBe('Within normal')
    expect(cells('Rejected and back')[1]).toBe('0 of 2')
    expect(cells('Total')[1]).toBe('4 now, 5 before')
    expect(cells('Cost')[1]).toBe('$0.05 for this test')
    expect(screen.getByRole('heading', { name: 'New suggestions, 1' })).toBeTruthy()
    expect(screen.getByText(/The record did not keep your correction instructions/)).toBeTruthy()
    expect(screen.getByRole('region', { name: 'What this test cannot tell you' })).toBeTruthy()
  })

  it('says when the failure came back, warns on a count too small to read, and has no warning for a full record', async () => {
    const test = doneTest('t-1')
    const part = test.result!.parts[0]!
    part.fromCurrent = []
    part.comparison.watched = { repeated: true, sameReplacement: false }
    part.comparison.label = null
    await openClosed([experimentOf([test], { state: 'closed' })])
    await openResult()

    const verdict = within(screen.getByRole('region', { name: 'Verdict' }))
    expect(verdict.getAllByText('A suggestion touched it')).toHaveLength(2)
    expect(verdict.getByText('Now does not match what you expect')).toBeTruthy()
    expect(
      screen.getByText('This part has too few accepted suggestions for a reading of its count.')
    ).toBeTruthy()
    expect(screen.queryByText(/The record did not keep/)).toBeNull()
  })

  it('leaves out the watched point when the test watched no suggestion', async () => {
    const test = doneTest('t-1')
    test.result!.parts[0]!.comparison.watched = null
    await openClosed([experimentOf([test], { state: 'closed' })])
    await openResult()

    expect(screen.queryByText('Now matches what you expect')).toBeNull()
    expect(screen.queryByText('This replay')).toBeNull()
  })

  it('shows the text before, with the decisions, and now, with the replay’s own suggestions', async () => {
    const hub = await openClosed()
    await openResult()

    fireEvent.click(screen.getByRole('tab', { name: 'Text' }))

    const before = within(await screen.findByRole('region', { name: 'Before' }))
    const now = within(screen.getByRole('region', { name: 'Now' }))
    expect(before.getByText('Accepted')).toBeTruthy()
    expect(before.getByText('Rejected')).toBeTruthy()
    expect(now.getByText('climbed up the hill')).toBeTruthy()
    expect(now.getByText('began at dawn')).toBeTruthy()
    expect(now.queryByText('Accepted')).toBeNull()
    expect(hub.testRecord).toHaveBeenCalledWith('t-1')
  })

  it('compares each step on both sides, saying which the test ran again and which it changed', async () => {
    await openClosed()
    await openResult()

    fireEvent.click(screen.getByRole('tab', { name: 'Step detail' }))

    const strip = await screen.findByRole('button', { name: /3\. Correction/ })
    expect(strip.textContent).toContain('Ran: prompt changed')
    expect(screen.getByRole('button', { name: /1\. Load profile/ }).textContent).toContain('Reused')
    expect(screen.getByRole('button', { name: /4\. Save/ }).textContent).toContain('Test only')
    const recorded = within(screen.getByRole('region', { name: 'Recorded' }))
    const now = within(screen.getByRole('region', { name: 'Now' }))
    expect(recorded.getByText('correction · a1b2c3d')).toBeTruthy()
    expect(now.getByText('correction · e5f6a7b')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /2\. Quick checks/ }))
    expect(within(screen.getByRole('region', { name: 'Now' })).queryByText('Model')).toBeNull()
  })
})

describe('the result of a test with several parts', () => {
  /** A test of the two parts of the invented analysis. */
  const several = () => {
    const done = doneTest('t-1')
    const first = done.result!.parts[0]!
    return {
      ...done,
      parts: [
        { chunkId: 'c-1', part: 0 },
        { chunkId: 'c-1', part: 1 }
      ],
      result: {
        ...done.result!,
        parts: [
          first,
          { ...first, part: 1, comparison: { ...first.comparison, label: 'worse' as const, watched: null } }
        ]
      }
    }
  }

  it('opens at the table of every part, with their totals, and each part leads into its own result', async () => {
    await openClosed([experimentOf([several()], { state: 'closed' })])
    await showResults()

    fireEvent.click(screen.getByRole('button', { name: /Test 1 · 2 parts/ }))

    expect(await screen.findByRole('heading', { level: 1, name: /whole analysis$/ })).toBeTruthy()
    expect(screen.getByText('Clear worsening in at least one part.')).toBeTruthy()
    const table = within(screen.getByRole('table', { name: 'Parts of the test' }))
    expect(table.getByText('All 2 parts')).toBeTruthy()
    expect(within(table.getByText('All 2 parts').closest('tr')!).getByText('2 of 6')).toBeTruthy()
    fireEvent.click(table.getByRole('button', { name: 'Part 2' }))
    await waitFor(() => expect(screen.getByRole('heading', { level: 1 }).textContent).toMatch(/part 2$/))
    expect(await screen.findAllByText('Clear worsening')).not.toHaveLength(0)
  })
})

describe('the result of a test of one recorded step', () => {
  /** The day the invented span test finished, as the screen writes it. */
  const DAY = formatLocalDay('2026-12-19T22:10:00.000Z')

  /** Opens the closed experiment, its results and the result of its one span test. */
  async function openSpanResult(test = spanDoneTest('t-1')) {
    const hub = await openClosed([experimentOf([test], { state: 'closed' })], [])
    await showResults()
    fireEvent.click(screen.getByRole('button', { name: 'Test 1' }))
    await screen.findByRole('region', { name: 'Expectation' })
    return hub
  }

  /** The name and value of every fact a card lists. */
  const factsOf = (element: HTMLElement) =>
    Object.fromEntries(
      within(element)
        .queryAllByRole('term')
        .map((term) => [term.textContent, term.nextElementSibling?.textContent])
    )

  it('shows both answers exactly with the expectation and each side’s model, tier and version, and no verdict', async () => {
    const hub = await openSpanResult()
    const span = spanDoneTest('t-1').result!.span!

    expect(
      screen.getByRole('heading', { level: 1, name: `Test of ${DAY}, recorded step feedback` })
    ).toBeTruthy()
    const expectation = within(screen.getByRole('region', { name: 'Expectation' }))
    expect(expectation.getByText('Your agent expects')).toBeTruthy()
    expect(expectation.getByText('The feedback stops rewriting the author’s sentences.')).toBeTruthy()

    const recorded = screen.getByRole('region', { name: 'Recorded' })
    const replay = screen.getByRole('region', { name: 'Replay' })
    expect(factsOf(recorded)).toEqual({
      Model: 'claude-sonnet-5-5',
      'Fast tier': 'not used',
      'Prompt version': 'a1b2c3d'
    })
    expect(factsOf(replay)).toEqual({
      Model: 'gpt-5-mini',
      'Fast tier': 'used',
      'Prompt version': 'e5f6a7b'
    })
    expect(recorded.querySelector('pre')?.textContent).toBe(JSON.stringify(span.before, null, 2))
    expect(replay.querySelector('pre')?.textContent).toBe(JSON.stringify(span.after, null, 2))

    expect(screen.queryByRole('region', { name: 'Verdict' })).toBeNull()
    expect(screen.queryByRole('tab')).toBeNull()
    expect(screen.queryByText(/failure did not repeat|Clear worsening|No clear damage/)).toBeNull()
    expect(hub.testRecord).not.toHaveBeenCalled()
    expect(window.hub.observability.analysis).not.toHaveBeenCalledWith('')
  })

  it('shows only the model, tier and version the record kept, and says when the agent gave no expectation', async () => {
    const test = spanDoneTest('t-1')
    test.expects = null
    test.result!.span!.provenance.recorded = {
      provider: null,
      model: null,
      fastTier: null,
      promptVersion: null
    }
    await openSpanResult(test)

    expect(
      within(screen.getByRole('region', { name: 'Expectation' })).getByText(
        'Your agent did not say what it expects.'
      )
    ).toBeTruthy()
    expect(factsOf(screen.getByRole('region', { name: 'Recorded' }))).toEqual({})
    expect(factsOf(screen.getByRole('region', { name: 'Replay' }))).toEqual({
      Model: 'gpt-5-mini',
      'Fast tier': 'used',
      'Prompt version': 'e5f6a7b'
    })
    expect(screen.getByRole('region', { name: 'Recorded' }).querySelector('pre')?.textContent).toBe(
      JSON.stringify(test.result!.span!.before, null, 2)
    )
  })

  it('says the record kept no answer when a finished span test has none', async () => {
    const test = spanTestOf('t-1', {
      state: 'done',
      finishedAt: '2026-12-19T22:10:00.000Z',
      result: { cost: 0.02, tokens: 0, requests: 1, parts: [] }
    })
    await openClosed([experimentOf([test], { state: 'closed' })], [])
    await showResults()
    fireEvent.click(screen.getByRole('button', { name: 'Test 1' }))

    expect(await screen.findByText('The record kept no answer of this recorded step.')).toBeTruthy()
    expect(
      screen.getByRole('heading', { level: 1, name: `Test of ${DAY}, recorded step feedback` })
    ).toBeTruthy()
    expect(screen.queryByRole('region', { name: 'Verdict' })).toBeNull()
  })
})

describe('the report rows of a span test', () => {
  it('shows the recorded step with placeholders in shared counts and keeps the part row and the link to the span result', async () => {
    await openClosed([experimentOf([doneTest('t-1'), spanDoneTest('t-2')], { state: 'closed' })], [])
    await showResults()
    const rows = within(screen.getByRole('table', { name: 'Tests of this session' }))
      .getAllByRole('row')
      .slice(1)
    const [partRow, spanRow] = rows

    expect(spanRow!.textContent).not.toContain('0 of 0')
    expect(spanRow!.textContent).not.toContain('No watched point')
    expect(
      within(partRow!)
        .getAllByRole('cell')
        .map((cell) => cell.textContent)
    ).toEqual([
      'Test 1',
      expect.stringContaining('Correction prompt, 1 edit'),
      'Did not repeat',
      expect.stringContaining('1 of 3'),
      '4',
      '$0.05'
    ])
    expect(
      within(spanRow!)
        .getAllByRole('cell')
        .map((cell) => cell.textContent)
    ).toEqual(['Test 2', expect.stringContaining('recorded step feedback · 1 edit'), '—', '—', '—', '$0.02'])

    fireEvent.click(within(spanRow!).getByRole('button', { name: 'Test 2' }))

    expect(await screen.findByRole('region', { name: 'Expectation' })).toBeTruthy()
  })
})
