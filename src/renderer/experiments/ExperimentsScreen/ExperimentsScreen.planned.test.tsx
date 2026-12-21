// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import type { ExperimentDetail, ObservabilityAnalysisDetail } from '../../../shared/bridge'
import { recordedDetail } from '../../datasets/recorded-parts/recorded-parts.fixtures'
import { formatLocalDay, formatMoment } from '../../metrics/format'
import { ExperimentsScreen } from './ExperimentsScreen'
import { doneTest, experimentOf, experimentsHub, testOf } from './experiments-screen.fixtures'

beforeAll(() => {
  // happy-dom cancels Web Animations on unmount and reports it; Fluent skips motion without `animate`.
  Object.defineProperty(Element.prototype, 'animate', { value: undefined, configurable: true })
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

/** The system text the recorded correction ran with: four lines, the second one twice. */
const SYSTEM = [
  'Fix spelling and grammar.',
  'Suggest a more precise word.',
  'Explain each change.',
  'Suggest a more precise word.'
].join('\n')

/** The day the invented analysis was recorded, as the screens write it. */
const DAY = formatLocalDay('2026-12-17T19:05:01.000Z')

/** Shows the experiments of a hub whose record has that system text, opens the first one and waits for its steps. */
async function openWith(...experiments: ExperimentDetail[]) {
  return openWithSystem(SYSTEM, ...experiments)
}

/** The same, with the system text of the recorded correction given as `system`. */
async function openWithSystem(system: string, ...experiments: ExperimentDetail[]) {
  const recorded = recordedDetail()
  return openWithRecord(
    {
      ...recorded,
      spans: recorded.spans.map((span) => (span.step === 'correction' ? { ...span, system } : span))
    },
    ...experiments
  )
}

/** The same, with the recorded analysis given as `record`. */
async function openWithRecord(record: ObservabilityAnalysisDetail, ...experiments: ExperimentDetail[]) {
  const hub = experimentsHub(experiments)
  window.hub.observability.analysis = vi.fn(async () => record)
  render(<ExperimentsScreen />)
  await screen.findByRole('table', { name: 'Experiments' })
  fireEvent.click(screen.getAllByRole('button', { name: 'Open' })[0]!)
  await screen.findByRole('region', { name: 'Step 2: Tests' })
  return hub
}

/** A test with three changes over two texts of the correction and one of a step the record did not keep. */
const PLANNED = testOf('t-1', {
  edits: [
    { pass: 'correction', old: 'Explain each change.', new: 'Explain each change briefly.' },
    { pass: 'correction', old: 'Irene climbed', new: 'Irene walked' },
    { pass: 'correction', old: 'Suggest a more precise word.', new: 'Suggest a word.' },
    { pass: 'instructions', old: 'Respect the voseo.', new: 'Keep the voseo.' }
  ],
  expects: 'The accepted correction stays, and the rejected synonyms do not come back.'
})

/** The lines a place of a change shows, as text. */
function linesOf(place: HTMLElement): string[] {
  return within(place)
    .getAllByRole('listitem')
    .map((line) => line.textContent ?? '')
}

describe('the header of an experiment', () => {
  it('says how many tests are planned, with how many already ran when there are some', async () => {
    await openWith(experimentOf([testOf('t-1')]))
    expect(
      within(screen.getByRole('banner')).getByText(
        `Started ${formatMoment('2026-12-18T17:31:00.000Z')} · step 2 of 3 · 1 test planned · $0.00 so far`
      )
    ).toBeTruthy()
    cleanup()

    await openWith(experimentOf([doneTest('t-0'), testOf('t-1')]))
    expect(
      within(screen.getByRole('banner')).getByText(
        `Started ${formatMoment('2026-12-18T17:31:00.000Z')} · step 2 of 3 · 1 test run · 1 test planned · $0.05 so far`
      )
    ).toBeTruthy()
  })

  it('keeps the header line as it was when no test is planned', async () => {
    await openWith(experimentOf([]))
    expect(
      within(screen.getByRole('banner')).getByText(
        `Started ${formatMoment('2026-12-18T17:31:00.000Z')} · step 2 of 3 · 0 tests run · $0.00 so far`
      )
    ).toBeTruthy()
    cleanup()

    await openWith(experimentOf([doneTest('t-0')]))
    expect(
      within(screen.getByRole('banner')).getByText(
        `Started ${formatMoment('2026-12-18T17:31:00.000Z')} · step 2 of 3 · 1 test run · $0.05 so far`
      )
    ).toBeTruthy()
  })
})

describe('the question of an experiment', () => {
  it('shows the question the agent set under the title', async () => {
    await openWith(experimentOf([], { question: 'Does the dash after speech keep its capital?' }))

    const header = within(screen.getByRole('banner'))
    expect(header.getByText('Question')).toBeTruthy()
    expect(header.getByText('Does the dash after speech keep its capital?')).toBeTruthy()
  })

  it('says the agent writes it when it starts work while it has given none', async () => {
    await openWith(experimentOf([]))

    expect(
      within(screen.getByRole('banner')).getByText('Your agent writes it when it starts work.')
    ).toBeTruthy()
  })
})

describe('the problem in step 1', () => {
  it('lists what the suggestion changes, the decision, its category, the model’s reason and the step and prompt that made it', async () => {
    await openWith(experimentOf([]))
    const problem = within(screen.getByRole('region', { name: 'Step 1: The problem' }))
    await problem.findByText('Reason the model gave')

    const facts = Object.fromEntries(
      problem.getAllByRole('term').map((term) => [term.textContent, term.nextElementSibling?.textContent])
    )
    expect(facts).toEqual({
      Original: 'At the moment when',
      Replacement: 'When',
      'Your decision': 'Rejected in Word',
      Category: 'estilo',
      'Reason the model gave': 'A shorter form.',
      'Made by': 'Correction step · prompt a1b2c3d'
    })
    expect(
      problem.getByText(
        `Part 1 of Chapter notes, ${DAY} · 2 suggestions in this part: 1 accepted, 1 rejected · s-2`
      )
    ).toBeTruthy()
    expect(problem.getByRole('button', { name: 'Open the part' })).toBeTruthy()
    expect(problem.getByRole('button', { name: 'Why it was suggested' })).toBeTruthy()
  })

  it('says who made a static finding with no prompt, and that the model gave no reason when none was recorded', async () => {
    await openWith(
      experimentOf([], { problem: { suggestionId: 's-3', analysisId: 'an-1', chunkId: 'c-1', part: 1 } })
    )
    const problem = within(screen.getByRole('region', { name: 'Step 1: The problem' }))
    await problem.findByText('Made by')

    const made = problem.getByText('Made by').nextElementSibling?.textContent
    expect(made).toBe('Quick checks step')
    expect(
      problem.getByText(/1 suggestion in this part: 0 accepted, 0 rejected, 1 undecided · s-3/)
    ).toBeTruthy()
  })
})

describe('a planned test in step 2', () => {
  it('shows what it replays, what it costs, the buttons that open the part and start it, and what the agent expects', async () => {
    await openWith(experimentOf([PLANNED]))
    const test = within(await screen.findByRole('region', { name: 'Test 1' }))

    expect(test.getByText('Planned')).toBeTruthy()
    expect(test.getByText(/Replays part 1 of/)).toBeTruthy()
    expect(await test.findByRole('button', { name: `Chapter notes, ${DAY}` })).toBeTruthy()
    expect(test.getByText('About $0.40 · 3 model requests')).toBeTruthy()
    expect(test.getByRole('button', { name: 'Open the part' })).toBeTruthy()
    expect(test.getByRole('button', { name: 'Start test' })).toBeTruthy()
    expect(test.getByText('4 changes in 2 steps, applied together in one replay')).toBeTruthy()
    expect(
      test.getByText(
        'The replay runs the whole analysis of the part with all four changes at once, so you see how they work together, not each one alone.'
      )
    ).toBeTruthy()
    expect(test.getByText('Your agent expects')).toBeTruthy()
    expect(
      test.getByText('The accepted correction stays, and the rejected synonyms do not come back.')
    ).toBeTruthy()
    expect(screen.getByText("Your agent's own cards, if it places any, are on the canvas.")).toBeTruthy()
  })

  it('groups the changes by step and text, each with its lines and one line of context, every place a repeated text is in, and what is not recorded', async () => {
    await openWith(experimentOf([PLANNED]))
    const test = within(await screen.findByRole('region', { name: 'Test 1' }))
    await test.findByRole('group', { name: 'Step Correction · system text · prompt a1b2c3d' })

    const groups = test.getAllByRole('group').map((group) => group.getAttribute('aria-label'))
    expect(groups).toEqual([
      'Step Correction · system text · prompt a1b2c3d',
      'Step Correction · prompt a1b2c3d',
      'Step Preferences pass'
    ])
    const first = within(test.getByRole('group', { name: 'Step Correction · system text · prompt a1b2c3d' }))
    expect(first.getByText('· lines 2–4 of 4')).toBeTruthy()
    expect(linesOf(first.getByRole('list', { name: 'Change 1, lines 2–4' }))).toEqual([
      '2 Suggest a more precise word.',
      '3 − Explain each change.',
      '3 + Explain each change briefly.',
      '4 Suggest a more precise word.'
    ])
    expect(first.getByText('· lines 1–3 and 3–4 of 4')).toBeTruthy()
    expect(linesOf(first.getByRole('list', { name: 'Change 2, lines 3–4' }))).toEqual([
      '3 Explain each change.',
      '4 − Suggest a more precise word.',
      '4 + Suggest a word.'
    ])
    const prompt = within(test.getByRole('group', { name: 'Step Correction · prompt a1b2c3d' }))
    expect(prompt.getByText('Change 3')).toBeTruthy()
    expect(prompt.getByText('· lines 1–2 of 2')).toBeTruthy()
    const missing = within(test.getByRole('group', { name: 'Step Preferences pass' }))
    expect(missing.getByText('Change 4')).toBeTruthy()
    expect(missing.getByText('· where it goes is not recorded')).toBeTruthy()
    expect(linesOf(missing.getByRole('list', { name: 'Change 4' }))).toEqual([
      '− Respect the voseo.',
      '+ Keep the voseo.'
    ])
    expect(missing.queryByRole('button', { name: /See the whole prompt/ })).toBeNull()
  })

  it('shows repeated matches on the same line as separate occurrences without a React key warning', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    try {
      const edits = [{ pass: 'correction', old: 'Suggest a word', new: 'Suggest one word' }]
      await openWithSystem(
        'Fix spelling and grammar.\nSuggest a word and Suggest a word.\nExplain each change.',
        experimentOf([testOf('t-1', { edits })])
      )
      const test = within(await screen.findByRole('region', { name: 'Test 1' }))
      await test.findByRole('group', { name: 'Step Correction · system text · prompt a1b2c3d' })

      expect(test.getByText('· lines 1–3 and 1–3 of 3')).toBeTruthy()
      const occurrences = test.getAllByRole('list', { name: 'Change 1, lines 1–3' })
      expect(occurrences.map(linesOf)).toEqual([
        [
          '1 Fix spelling and grammar.',
          '2 − Suggest a word and Suggest a word.',
          '2 + Suggest one word and Suggest a word.',
          '3 Explain each change.'
        ],
        [
          '1 Fix spelling and grammar.',
          '2 − Suggest a word and Suggest a word.',
          '2 + Suggest a word and Suggest one word.',
          '3 Explain each change.'
        ]
      ])
      expect(error.mock.calls.filter((call) => call.join(' ').includes('same key'))).toEqual([])
    } finally {
      error.mockRestore()
    }
  })

  it('opens the whole recorded prompt of a change, and closes it', async () => {
    await openWith(experimentOf([PLANNED]))
    const test = within(await screen.findByRole('region', { name: 'Test 1' }))

    fireEvent.click(await test.findByRole('button', { name: 'See the whole prompt of change 1' }))

    const dialog = within(await screen.findByRole('dialog'))
    expect(dialog.getByText('System text of Correction, as recorded')).toBeTruthy()
    expect(dialog.getByText(/Explain each change\. Suggest a more precise word\./)).toBeTruthy()
    // Fluent keeps the surface hidden from the accessibility tree until its opening motion ends.
    fireEvent.click(await dialog.findByRole('button', { name: 'Close' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })

  it('closes the whole prompt with Escape too', async () => {
    await openWith(experimentOf([PLANNED]))
    const test = within(await screen.findByRole('region', { name: 'Test 1' }))

    fireEvent.click(await test.findByRole('button', { name: 'See the whole prompt of change 3' }))
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByText('Prompt of Correction, as recorded')).toBeTruthy()
    fireEvent.keyDown(dialog, { key: 'Escape' })

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })

  it('says the agent did not say what it expects, and that a test with no change runs the hub as it is', async () => {
    await openWith(experimentOf([testOf('t-1', { edits: [] })]))
    const test = within(await screen.findByRole('region', { name: 'Test 1' }))

    expect(test.getByText('No change: it runs the hub as it is')).toBeTruthy()
    expect(test.getByText('Your agent did not say what it expects.')).toBeTruthy()
    expect(test.queryByRole('group')).toBeNull()
  })

  it('starts it with one call to the bridge, however often the button is pressed', async () => {
    const { startTest } = await openWith(experimentOf([PLANNED]))
    const start = within(await screen.findByRole('region', { name: 'Test 1' })).getByRole('button', {
      name: 'Start test'
    })

    fireEvent.click(start)
    fireEvent.click(start)

    await waitFor(() => expect(startTest).toHaveBeenCalledOnce())
    expect(startTest).toHaveBeenCalledWith('t-1')
    await waitFor(() => expect(screen.queryByRole('button', { name: /Start test|Starting/ })).toBeNull())
  })

  it('opens the part the test replays in the recorded analysis, and comes back', async () => {
    await openWith(experimentOf([testOf('t-1', { parts: [{ chunkId: 'c-1', part: 1 }] })]))
    const test = within(await screen.findByRole('region', { name: 'Test 1' }))

    fireEvent.click(test.getByRole('button', { name: 'Open the part' }))

    expect(await screen.findByRole('button', { name: /^Part 2/, pressed: true })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Dialogue dash after speech' }))
    expect(await screen.findByRole('region', { name: 'Test 1' })).toBeTruthy()
  })

  it('keeps the tests already run beside the planned one, in the list the canvas step shows', async () => {
    await openWith(experimentOf([doneTest('t-0'), testOf('t-1')]))

    expect(await screen.findByRole('region', { name: 'Test 2' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /^Show all tests/ }))
    expect(within(screen.getByRole('region', { name: 'Test 1' })).getByText('Done')).toBeTruthy()
  })

  it('keeps the original ordinals across planned cards and the run disclosure, and starts only the requested plan', async () => {
    const { startTest } = await openWith(
      experimentOf([
        testOf('t-1', { edits: [{ pass: 'correction', old: 'Fix spelling', new: 'Fix all spelling' }] }),
        testOf('t-2', { state: 'running' }),
        testOf('t-3', { edits: [{ pass: 'correction', old: 'Explain each change.', new: 'Explain.' }] })
      ])
    )
    const step = within(screen.getByRole('region', { name: 'Step 2: Tests' }))

    expect(within(screen.getByRole('region', { name: 'Test 1' })).getByText('Planned')).toBeTruthy()
    expect(within(screen.getByRole('region', { name: 'Test 3' })).getByText('Planned')).toBeTruthy()
    expect(step.getAllByRole('button', { name: 'Start test' })).toHaveLength(2)
    fireEvent.click(step.getByRole('button', { name: /^Show all tests/ }))

    expect(screen.getAllByRole('region', { name: 'Test 1' })).toHaveLength(1)
    const running = within(screen.getByRole('region', { name: 'Test 2' }))
    expect(running.getByText(/Running now/)).toBeTruthy()
    expect(running.queryByRole('button', { name: 'Start test' })).toBeNull()
    expect(step.getAllByRole('button', { name: 'Start test' })).toHaveLength(2)
    fireEvent.click(
      within(screen.getByRole('region', { name: 'Test 3' })).getByRole('button', { name: 'Start test' })
    )

    await waitFor(() => expect(startTest).toHaveBeenCalledOnce())
    expect(startTest).toHaveBeenCalledWith('t-3')
  })

  it('shows the verified locations of distinct recorded prompt variants of each selected part with their full prompts', async () => {
    const recorded = recordedDetail()
    const record = {
      ...recorded,
      spans: recorded.spans.map((span) => {
        if (span.id === 'p0-fix')
          return {
            ...span,
            system: 'You are a careful copy editor.',
            input: 'Needle alpha line one.\nsecond line alpha.\nthird line alpha.',
            promptVersion: 'v-alpha'
          }
        if (span.id === 'p1-fix')
          return {
            ...span,
            system: 'You are a careful copy editor.',
            input: 'beta line one.\nbeta line two.\nNeedle beta line three.\nbeta line four.',
            promptVersion: 'v-beta'
          }
        return span
      })
    }
    await openWithRecord(
      record,
      experimentOf([
        testOf('t-1', {
          parts: [
            { chunkId: 'c-1', part: 0 },
            { chunkId: 'c-1', part: 1 }
          ],
          edits: [{ pass: 'correction', old: 'Needle', new: 'Thread' }]
        })
      ])
    )
    const test = within(await screen.findByRole('region', { name: 'Test 1' }))
    await test.findByRole('group', { name: 'Step Correction · prompt v-alpha · Part 1' })

    const alpha = within(test.getByRole('group', { name: 'Step Correction · prompt v-alpha · Part 1' }))
    const beta = within(test.getByRole('group', { name: 'Step Correction · prompt v-beta · Part 2' }))
    expect(linesOf(alpha.getByRole('list', { name: 'Change 1, lines 1–2' }))).toEqual([
      '1 − Needle alpha line one.',
      '1 + Thread alpha line one.',
      '2 second line alpha.'
    ])
    expect(linesOf(beta.getByRole('list', { name: 'Change 1, lines 2–4' }))).toEqual([
      '2 beta line two.',
      '3 − Needle beta line three.',
      '3 + Thread beta line three.',
      '4 beta line four.'
    ])

    fireEvent.click(alpha.getByRole('button', { name: /See the whole prompt/ }))
    expect((await screen.findByRole('dialog')).textContent).toContain(
      'Needle alpha line one.\nsecond line alpha.\nthird line alpha.'
    )
    fireEvent.click(await screen.findByRole('button', { name: 'Close' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    const liveBeta = await screen.findByRole('group', { name: 'Step Correction · prompt v-beta · Part 2' })
    fireEvent.click(await within(liveBeta).findByRole('button', { name: /See the whole prompt/ }))
    const betaDialog = await screen.findByRole('dialog')
    expect(betaDialog.textContent).toContain(
      'beta line one.\nbeta line two.\nNeedle beta line three.\nbeta line four.'
    )
    expect(betaDialog.textContent).not.toContain('Needle alpha line one.')
  })

  it('keeps a part without a recorded source explicitly unavailable without preventing the plan', async () => {
    const recorded = recordedDetail()
    const record = {
      ...recorded,
      spans: recorded.spans.map((span) => {
        if (span.id === 'p0-fix')
          return {
            ...span,
            system: 'You are a careful copy editor.',
            input: 'Needle alpha line one.',
            promptVersion: 'v-alpha'
          }
        if (span.id === 'p1-fix')
          return {
            ...span,
            system: 'You are a careful copy editor.',
            input: 'beta has no match.',
            promptVersion: 'v-beta'
          }
        return span
      })
    }
    const { startTest } = await openWithRecord(
      record,
      experimentOf([
        testOf('t-1', {
          parts: [
            { chunkId: 'c-1', part: 0 },
            { chunkId: 'c-1', part: 1 }
          ],
          edits: [{ pass: 'correction', old: 'Needle', new: 'Thread' }]
        })
      ])
    )
    const test = within(await screen.findByRole('region', { name: 'Test 1' }))
    await test.findByRole('group', { name: 'Step Correction · prompt v-alpha · Part 1' })

    const missing = within(test.getByRole('group', { name: 'Step Correction · Part 2' }))
    expect(missing.getByText('Change 1')).toBeTruthy()
    expect(missing.getByText('· where it goes is not recorded')).toBeTruthy()
    expect(test.getByText('1 change in 1 step')).toBeTruthy()
    fireEvent.click(test.getByRole('button', { name: 'Start test' }))
    await waitFor(() => expect(startTest).toHaveBeenCalledWith('t-1'))
  })

  it('counts one configured edit that matches both system text and prompt once while showing both sites as Change 1', async () => {
    const recorded = recordedDetail()
    const record = {
      ...recorded,
      spans: recorded.spans.map((span) =>
        span.id === 'p0-fix'
          ? { ...span, system: 'Use the word.\nKeep the tone.', input: 'Use the word in the text.' }
          : span
      )
    }
    await openWithRecord(
      record,
      experimentOf([
        testOf('t-1', {
          edits: [{ pass: 'correction', old: 'Use the word', new: 'Prefer the word' }]
        })
      ])
    )
    const test = within(await screen.findByRole('region', { name: 'Test 1' }))
    await test.findByRole('group', { name: 'Step Correction · system text · prompt a1b2c3d' })

    expect(test.getByText('1 change in 1 step')).toBeTruthy()
    expect(test.queryByText(/applied together in one replay/)).toBeNull()
    const system = within(test.getByRole('group', { name: 'Step Correction · system text · prompt a1b2c3d' }))
    const prompt = within(test.getByRole('group', { name: 'Step Correction · prompt a1b2c3d' }))
    expect(system.getByText('Change 1')).toBeTruthy()
    expect(prompt.getByText('Change 1')).toBeTruthy()
    expect(system.queryByText('Change 2')).toBeNull()
    expect(prompt.queryByText('Change 2')).toBeNull()
    expect(linesOf(system.getByRole('list', { name: 'Change 1, lines 1–2' }))).toEqual([
      '1 − Use the word.',
      '1 + Prefer the word.',
      '2 Keep the tone.'
    ])
    expect(linesOf(prompt.getByRole('list', { name: 'Change 1, lines 1–1' }))).toEqual([
      '1 − Use the word in the text.',
      '1 + Prefer the word in the text.'
    ])
  })

  it('shows one Start action for a planned test among run tests, reaches the run outcome and starts only that test', async () => {
    const { startTest, get } = await openWith(experimentOf([doneTest('t-0'), testOf('t-1')]))
    const step = within(screen.getByRole('region', { name: 'Step 2: Tests' }))

    expect(step.getAllByRole('button', { name: 'Start test' })).toHaveLength(1)
    fireEvent.click(step.getByRole('button', { name: /^Show all tests/ }))
    expect(step.getAllByRole('button', { name: 'Start test' })).toHaveLength(1)
    const done = within(screen.getByRole('region', { name: 'Test 1' }))
    expect(done.getByText('Done')).toBeTruthy()
    expect(done.queryByRole('button', { name: 'Start test' })).toBeNull()
    const planned = within(screen.getByRole('region', { name: 'Test 2' }))

    fireEvent.click(planned.getByRole('button', { name: 'Start test' }))

    await waitFor(() => expect(startTest).toHaveBeenCalledOnce())
    expect(startTest).toHaveBeenCalledWith('t-1')
    await waitFor(() => expect(get.mock.calls.length).toBeGreaterThan(1))
    const all = screen.queryByRole('button', { name: /^Show all tests/ })
    if (all) fireEvent.click(all)
    await within(screen.getByRole('region', { name: 'Test 2' })).findByText(/Running now/)
  })
})
