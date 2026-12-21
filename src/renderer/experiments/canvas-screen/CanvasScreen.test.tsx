// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { ExperimentsScreen } from '../ExperimentsScreen/ExperimentsScreen'
import {
  cardOf,
  doneTest,
  experimentOf,
  experimentsHub,
  testOf
} from '../ExperimentsScreen/experiments-screen.fixtures'
import { CanvasPreview } from '../canvas-preview'
import { POLL_MS } from '../use-poll'
import { canvasMetaOf } from './canvas-screen.helpers'

beforeAll(() => {
  // happy-dom cancels Web Animations on unmount and reports it; Fluent skips motion without `animate`.
  Object.defineProperty(Element.prototype, 'animate', { value: undefined, configurable: true })
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

/** Opens the first experiment of the list and then its canvas. */
async function openCanvas(...hubArgs: Parameters<typeof experimentsHub>) {
  const hub = experimentsHub(...hubArgs)
  render(<ExperimentsScreen />)
  await screen.findByRole('table', { name: 'Experiments' })
  fireEvent.click(screen.getByRole('button', { name: 'Open' }))
  await screen.findByRole('region', { name: 'Step 2: Tests' })
  fireEvent.click(screen.getByRole('button', { name: 'Open canvas' }))
  await screen.findByRole('region', { name: 'Canvas' })
  return hub
}

/** A card of kind `kind` inside the canvas, found by its title. */
const card = (title: string) => within(screen.getByRole('region', { name: title }))

/** The percentage the zoom strip says. */
const zoom = () => screen.getByLabelText('Zoom level').textContent

describe('the tests step with a canvas', () => {
  it('shows the canvas in small with the button that opens it, and keeps the tests already run behind one more button', async () => {
    experimentsHub(
      [experimentOf([testOf('t-1'), doneTest('t-2')])],
      [cardOf('c-1', { kind: 'requirements', data: { items: [{ text: 'a' }] } })]
    )
    render(<ExperimentsScreen />)
    await screen.findByRole('table', { name: 'Experiments' })

    fireEvent.click(screen.getByRole('button', { name: 'Open' }))
    const step = within(await screen.findByRole('region', { name: 'Step 2: Tests' }))

    expect(step.getByRole('img', { name: 'The canvas in small' })).toBeTruthy()
    expect(step.getByText(/^The only free-form step\./)).toBeTruthy()
    expect(step.getByRole('button', { name: 'Open canvas' })).toBeTruthy()
    expect(step.getByText('1 test is waiting for your OK.')).toBeTruthy()
    // The planned test is shown in full above the canvas step (mockup 6d); the one already run waits behind the button.
    expect(step.getAllByRole('region', { name: 'Test 1' })).toHaveLength(1)
    expect(within(step.getByRole('region', { name: 'Test 1' })).getByText('Planned')).toBeTruthy()
    expect(step.getAllByRole('button', { name: 'Start test' })).toHaveLength(1)
    expect(step.queryByRole('region', { name: 'Test 2' })).toBeNull()
    fireEvent.click(step.getByRole('button', { name: 'Show all tests (2)' }))
    expect(step.getAllByRole('region', { name: 'Test 1' })).toHaveLength(1)
    expect(within(step.getByRole('region', { name: 'Test 1' })).getByText('Planned')).toBeTruthy()
    expect(step.getAllByRole('button', { name: 'Start test' })).toHaveLength(1)
    expect(step.getByRole('region', { name: 'Test 2' })).toBeTruthy()
    fireEvent.click(step.getByRole('button', { name: 'Hide all tests (2)' }))
    expect(step.getAllByRole('region', { name: 'Test 1' })).toHaveLength(1)
    expect(step.getAllByRole('button', { name: 'Start test' })).toHaveLength(1)
    expect(step.queryByRole('region', { name: 'Test 2' })).toBeNull()
  })

  it('opens the canvas and leads back to the experiment and to the list', async () => {
    await openCanvas([experimentOf([doneTest('t-1')])])

    expect(screen.getByRole('heading', { level: 1, name: 'Dialogue dash after speech' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Back to experiment' }))
    expect(await screen.findByRole('region', { name: 'Step 2: Tests' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Open canvas' }))
    await screen.findByRole('region', { name: 'Canvas' })

    fireEvent.click(screen.getByRole('button', { name: 'Experiments' }))
    expect(await screen.findByRole('table', { name: 'Experiments' })).toBeTruthy()
  })
})

describe('the canvas', () => {
  it('says what it is for while the agent has placed nothing', async () => {
    await openCanvas([experimentOf([])])

    expect(screen.getByText('Your agent shows its work here.')).toBeTruthy()
    expect(
      screen.getByText('Ask it for a test in its own window. Its cards appear on this canvas.')
    ).toBeTruthy()
  })

  it('draws a requirements card with the lines ticked that were met', async () => {
    await openCanvas(
      [experimentOf([])],
      [
        cardOf('c-1', {
          kind: 'requirements',
          data: { items: [{ text: 'No lowercase after a dash', met: true }, { text: 'Stay under $0.15' }] }
        })
      ]
    )

    const requirements = card('Requirements')
    expect(requirements.getByText('Hub card')).toBeTruthy()
    expect(requirements.getByText('No lowercase after a dash')).toBeTruthy()
    expect(requirements.getAllByRole('img').map((box) => box.getAttribute('aria-label'))).toEqual([
      'Met',
      'Not met yet'
    ])
  })

  it('draws the replay plan of a planned test from the stored test, and starts it with the plan’s button once', async () => {
    const { startTest } = await openCanvas(
      [experimentOf([testOf('t-1', { estimate: { cost: 0.09, tokens: 900, requests: 3 } })])],
      [cardOf('c-1', { kind: 'replay_plan', data: { testId: 't-1' } })]
    )

    const plan = card('Replay plan')
    expect(plan.getByText('part 1 of chunk c-1')).toBeTruthy()
    expect(plan.getByText('Correction prompt, 1 edit')).toBeTruthy()
    expect(plan.getByText('$0.09 · 900 tokens · 3 requests')).toBeTruthy()
    expect(plan.getByText('s-2')).toBeTruthy()
    const start = plan.getByRole('button', { name: 'Start test' })
    fireEvent.click(start)
    fireEvent.click(start)

    await waitFor(() => expect(startTest).toHaveBeenCalledOnce())
    expect(startTest).toHaveBeenCalledWith('t-1')
  })

  it('says where a started test is on its plan, and has no button once it is', async () => {
    await openCanvas(
      [experimentOf([testOf('t-1', { state: 'running' })])],
      [cardOf('c-1', { kind: 'replay_plan', data: { testId: 't-1' } })]
    )

    expect(card('Replay plan').getByText('Running')).toBeTruthy()
    // The only button left on the card is the one every card has, to comment on it.
    expect(
      card('Replay plan')
        .getAllByRole('button')
        .map((button) => button.getAttribute('aria-label'))
    ).toEqual(['Comment on Replay plan'])
  })

  it('shows how a test goes on its progress card, by its state', async () => {
    await openCanvas(
      [
        experimentOf([
          testOf('t-1'),
          testOf('t-2', { state: 'running' }),
          testOf('t-3', { state: 'failed', error: 'The model request failed: 429.' }),
          doneTest('t-4')
        ])
      ],
      ['t-1', 't-2', 't-3', 't-4'].map((testId, index) =>
        cardOf(`c-${index}`, { kind: 'progress', data: { testId } }, { x: index * 250 })
      )
    )

    const [planned, running, failed, done] = screen
      .getAllByRole('region', { name: 'Progress' })
      .map((region) => within(region))
    expect(planned!.getByText('Waiting for you to start it.')).toBeTruthy()
    expect(running!.getByText(/Running now/)).toBeTruthy()
    expect(failed!.getByText('The model request failed: 429.')).toBeTruthy()
    expect(done!.getByText('Spent $0.05 · 400 tokens · 2 requests')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Start test' })).toBeNull()
  })

  it('draws the counts of a finished test on its result card, and says a test not done has no result', async () => {
    await openCanvas(
      [experimentOf([doneTest('t-1'), testOf('t-2')])],
      [
        cardOf('c-1', { kind: 'result', data: { testId: 't-1' } }),
        cardOf('c-2', { kind: 'result', data: { testId: 't-2' } }, { x: 250 })
      ]
    )

    const [finished, waiting] = screen
      .getAllByRole('region', { name: 'Result' })
      .map((region) => within(region))
    expect(finished!.getByText('1 of 3')).toBeTruthy()
    expect(finished!.getByText('Within normal')).toBeTruthy()
    expect(waiting!.getByText('The test has not finished yet.')).toBeTruthy()
  })

  it('names each part on the result card of a test of several parts, and says when the failure came back', async () => {
    const test = doneTest('t-1')
    const first = test.result!.parts[0]!
    first.comparison.watched = { repeated: true, sameReplacement: true }
    test.result!.parts.push({ ...first, part: 1, comparison: { ...first.comparison, watched: null } })
    await openCanvas([experimentOf([test])], [cardOf('c-1', { kind: 'result', data: { testId: 't-1' } })])

    const card = within(screen.getByRole('region', { name: 'Result' }))
    expect(card.getAllByText(/^part \d of chunk/)).toHaveLength(2)
    expect(card.getAllByText('A suggestion')).toHaveLength(2)
    expect(card.queryByText('No suggestion')).toBeNull()
  })

  it('draws what changed in one part on the text card: lost, back and new, with the new suggestions', async () => {
    const test = doneTest('t-1')
    test.result!.parts[0]!.comparison.added = [{ anchor: 'a ratos', suggestedText: 'a veces' }, { anchor: 3 }]
    await openCanvas(
      [experimentOf([test])],
      [cardOf('c-1', { kind: 'text_before_now', data: { testId: 't-1', chunkId: 'c-1', part: 0 } })]
    )

    const text = card('Text before and now')
    expect(text.getByText('Lost 1')).toBeTruthy()
    expect(text.getByText('Back 0')).toBeTruthy()
    expect(text.getByText('New 2')).toBeTruthy()
    expect(text.getByText('a ratos')).toBeTruthy()
    expect(text.getByText('a veces')).toBeTruthy()
  })

  it('says a card’s test is not the experiment’s when the test is not among them', async () => {
    await openCanvas([experimentOf([])], [cardOf('c-1', { kind: 'progress', data: { testId: 'gone' } })])

    expect(card('Progress').getByText('This card shows a test that is not in this experiment.')).toBeTruthy()
  })

  it('stores the option the user picks on a choice, and shows it as picked', async () => {
    const { choose } = await openCanvas(
      [experimentOf([])],
      [
        cardOf('c-1', {
          kind: 'choose_one',
          data: { question: 'Which prompt?', options: ['Keep today’s', 'Go back'] }
        })
      ]
    )
    const choice = card('Choose one')
    expect(choice.getByText('Which prompt?')).toBeTruthy()
    expect(choice.queryByText(/You chose/)).toBeNull()

    fireEvent.click(choice.getByRole('button', { name: 'Go back' }))

    await waitFor(() => expect(choose).toHaveBeenCalledWith('c-1', 'Go back'))
    expect(await choice.findByText('You chose: Go back')).toBeTruthy()
    expect(choice.getByRole('button', { name: 'Go back' }).getAttribute('aria-pressed')).toBe('true')
  })

  it('says why the hub refused a choice', async () => {
    const { choose } = await openCanvas(
      [experimentOf([])],
      [cardOf('c-1', { kind: 'choose_one', data: { question: 'Which?', options: ['A', 'B'] } })]
    )
    choose.mockRejectedValueOnce(new Error('"A" is not one of the options of card c-1.'))

    fireEvent.click(card('Choose one').getByRole('button', { name: 'A' }))

    expect(await screen.findByText('"A" is not one of the options of card c-1.')).toBeTruthy()
  })

  it('draws a conclusion with a chip for each test it rests on', async () => {
    await openCanvas(
      [experimentOf([doneTest('t-1'), doneTest('t-2')])],
      [
        cardOf('c-1', {
          kind: 'conclusion',
          data: {
            headline: 'Kept: Correction prompt a41c9e2',
            text: 'Fewer accepted lost.',
            testIds: ['t-2', 't-1']
          }
        })
      ]
    )

    const conclusion = card('Conclusion')
    expect(conclusion.getByText('Kept: Correction prompt a41c9e2')).toBeTruthy()
    expect(conclusion.getByText('Fewer accepted lost.')).toBeTruthy()
    expect(conclusion.getByText('Test 2')).toBeTruthy()
    expect(conclusion.getByText('Test 1')).toBeTruthy()
  })

  it('places each card where it is stored, with the size it was given', async () => {
    await openCanvas(
      [experimentOf([])],
      [
        cardOf(
          'c-1',
          { kind: 'conclusion', data: { headline: 'h', text: 't', testIds: [] } },
          { x: 120, y: 80, w: 300, h: 150 }
        )
      ]
    )

    const frame = screen.getByRole('region', { name: 'Conclusion' })
    const place = frame.parentElement as HTMLElement
    expect(place.style.left).toBe('120px')
    expect(place.style.top).toBe('80px')
    expect(place.style.width).toBe('300px')
    expect(frame.style.minHeight).toBe('150px')
  })

  it('shows a card the agent places while the canvas is open, and one it removes goes', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] })
    const { cards } = await openCanvas([experimentOf([])], [])
    expect(screen.getByText('Your agent shows its work here.')).toBeTruthy()

    cards.push(
      cardOf('c-1', { kind: 'conclusion', data: { headline: 'Kept it', text: 'Why.', testIds: [] } })
    )
    await act(async () => void (await vi.advanceTimersByTimeAsync(POLL_MS)))
    expect(await screen.findByText('Kept it')).toBeTruthy()
    expect(screen.queryByText('Your agent shows its work here.')).toBeNull()

    cards.length = 0
    await act(async () => void (await vi.advanceTimersByTimeAsync(POLL_MS)))
    await waitFor(() => expect(screen.queryByText('Kept it')).toBeNull())
  })

  it('shows a test the user starts from a card as running, then as done, on its cards', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] })
    const { stored } = await openCanvas(
      [experimentOf([testOf('t-1')])],
      [
        cardOf('c-1', { kind: 'replay_plan', data: { testId: 't-1' } }),
        cardOf('c-2', { kind: 'progress', data: { testId: 't-1' } }, { x: 250 })
      ]
    )

    fireEvent.click(card('Replay plan').getByRole('button', { name: 'Start test' }))
    expect(await card('Progress').findByText(/Running now/)).toBeTruthy()
    stored[0]!.tests[0] = doneTest('t-1')
    await act(async () => void (await vi.advanceTimersByTimeAsync(POLL_MS)))

    expect(await card('Progress').findByText('Spent $0.05 · 400 tokens · 2 requests')).toBeTruthy()
  })
})

describe('moving around the canvas', () => {
  /** The transform of the layer the cards sit in. */
  const layer = () => screen.getByTestId('canvas-layer').style.transform

  it('pans when the surface is dragged, and not when a button is pressed', async () => {
    await openCanvas(
      [experimentOf([])],
      [cardOf('c-1', { kind: 'conclusion', data: { headline: 'h', text: 't', testIds: [] } })]
    )
    const surface = screen.getByRole('region', { name: 'Canvas' })
    const before = layer()

    fireEvent.pointerDown(surface, { clientX: 100, clientY: 100, button: 0, pointerId: 1 })
    fireEvent.pointerMove(surface, { clientX: 160, clientY: 130, pointerId: 1 })
    fireEvent.pointerUp(surface, { pointerId: 1 })

    expect(layer()).not.toBe(before)
    expect(layer()).toBe('translate(100px, 70px) scale(0.8)')
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Zoom in' }), {
      clientX: 0,
      clientY: 0,
      button: 0,
      pointerId: 1
    })
    fireEvent.pointerMove(surface, { clientX: 500, clientY: 500, pointerId: 1 })
    expect(layer()).toBe('translate(100px, 70px) scale(0.8)')
  })

  it('zooms with the wheel and with the strip, which says the zoom as a percentage', async () => {
    await openCanvas(
      [experimentOf([])],
      [cardOf('c-1', { kind: 'conclusion', data: { headline: 'h', text: 't', testIds: [] } })]
    )
    const surface = screen.getByRole('region', { name: 'Canvas' })
    expect(zoom()).toBe('80%')

    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }))
    expect(zoom()).toBe('100%')
    fireEvent.click(screen.getByRole('button', { name: 'Zoom out' }))
    fireEvent.click(screen.getByRole('button', { name: 'Zoom out' }))
    expect(zoom()).toBe('64%')
    fireEvent.wheel(surface, { deltaY: -200 })
    expect(Number.parseInt(zoom() ?? '0')).toBeGreaterThan(64)
    for (let i = 0; i < 12; i += 1) fireEvent.wheel(surface, { deltaY: 400 })
    expect(zoom()).toBe('25%')
  })
})

describe('cards whose data does not fit what is stored', () => {
  it('names a conclusion’s test by its place, and with a question mark when it is not there', async () => {
    await openCanvas(
      [experimentOf([doneTest('t-1')])],
      [cardOf('c-1', { kind: 'conclusion', data: { headline: 'h', text: 't', testIds: ['t-1', 'gone'] } })]
    )

    expect(card('Conclusion').getByText('Test 1')).toBeTruthy()
    expect(card('Conclusion').getByText('Test ?')).toBeTruthy()
  })

  it('shows a conclusion with no tests without chips', async () => {
    await openCanvas(
      [experimentOf([])],
      [cardOf('c-1', { kind: 'conclusion', data: { headline: 'h', text: 'Only words.', testIds: [] } })]
    )

    expect(card('Conclusion').getByText('Only words.')).toBeTruthy()
    expect(card('Conclusion').queryByText(/^Test /)).toBeNull()
  })

  it('shows a replay plan with no watched suggestion without that line', async () => {
    const test = testOf('t-1')
    test.watchedSuggestionId = null
    await openCanvas(
      [experimentOf([test])],
      [cardOf('c-1', { kind: 'replay_plan', data: { testId: 't-1' } })]
    )

    expect(card('Replay plan').queryByText('Watched')).toBeNull()
  })

  it('says the text card’s test has not finished, or has no such part', async () => {
    await openCanvas(
      [experimentOf([testOf('t-1'), doneTest('t-2')])],
      [
        cardOf('c-1', { kind: 'text_before_now', data: { testId: 't-1', chunkId: 'c-1', part: 0 } }),
        cardOf(
          'c-2',
          { kind: 'text_before_now', data: { testId: 't-2', chunkId: 'other', part: 9 } },
          { x: 250 }
        )
      ]
    )

    const [waiting, missing] = screen
      .getAllByRole('region', { name: 'Text before and now' })
      .map((region) => within(region))
    expect(waiting!.getByText('The test has not finished yet.')).toBeTruthy()
    expect(missing!.getByText(/holds no such part/)).toBeTruthy()
  })

  it('leaves out of a text card the new suggestions that name no words', async () => {
    const test = doneTest('t-1')
    test.result!.parts[0]!.comparison.added = [{ anchor: 3 }]
    await openCanvas(
      [experimentOf([test])],
      [cardOf('c-1', { kind: 'text_before_now', data: { testId: 't-1', chunkId: 'c-1', part: 0 } })]
    )

    expect(card('Text before and now').getByText('New 1')).toBeTruthy()
    expect(card('Text before and now').queryByText('→')).toBeNull()
  })
})

describe('the small canvas and the line under the title', () => {
  it('draws no cards when it is given none yet', () => {
    render(<CanvasPreview cards={undefined} />)

    expect(screen.getByRole('img', { name: 'The canvas in small' }).querySelectorAll('div')).toHaveLength(0)
  })

  it('says a closed experiment’s canvas without its step, and an empty one that nothing is placed', () => {
    const closed = experimentOf([doneTest('t-1')], { state: 'closed' })

    expect(canvasMetaOf(closed, 1)).toMatch(
      /^Saved · .* · 1 test run · \$0\.05 in total\. Each test is a row of cards/
    )
    expect(canvasMetaOf(experimentOf([]), 0)).toMatch(/^Step 2 of 3 · no tests yet/)
  })
})

describe('more ways around the canvas', () => {
  const layer = () => screen.getByTestId('canvas-layer').style.transform

  it('ignores a move with no press, a press of another button, and stops on cancel', async () => {
    await openCanvas(
      [experimentOf([])],
      [cardOf('c-1', { kind: 'conclusion', data: { headline: 'h', text: 't', testIds: [] } })]
    )
    const surface = screen.getByRole('region', { name: 'Canvas' })
    const start = layer()

    fireEvent.pointerMove(surface, { clientX: 50, clientY: 50, pointerId: 1 })
    fireEvent.pointerDown(surface, { clientX: 0, clientY: 0, button: 2, pointerId: 1 })
    fireEvent.pointerMove(surface, { clientX: 80, clientY: 80, pointerId: 1 })
    expect(layer()).toBe(start)

    fireEvent.pointerDown(surface, { clientX: 0, clientY: 0, button: 0, pointerId: 1 })
    fireEvent.pointerCancel(surface, { pointerId: 1 })
    fireEvent.pointerMove(surface, { clientX: 80, clientY: 80, pointerId: 1 })
    expect(layer()).toBe(start)
  })

  it('goes back to showing every card when Fit is pressed', async () => {
    const box = { left: 0, top: 0, width: 800, height: 600, right: 800, bottom: 600, x: 0, y: 0 }
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ ...box, toJSON: () => box })
    await openCanvas(
      [experimentOf([])],
      [cardOf('c-1', { kind: 'conclusion', data: { headline: 'h', text: 't', testIds: [] } })]
    )
    // The canvas opens at 80% with its cards at the corner, not fitted.
    expect(layer()).toBe('translate(16px, 40px) scale(0.8)')
    const opened = layer()
    fireEvent.wheel(screen.getByRole('region', { name: 'Canvas' }), {
      deltaY: -300,
      clientX: 100,
      clientY: 100
    })
    expect(layer()).not.toBe(opened)

    fireEvent.click(screen.getByRole('button', { name: 'Fit' }))

    expect(layer()).toBe('translate(255px, 200px) scale(1)')
    vi.restoreAllMocks()
  })

  it('refuses a choice on a card the hub does not have', async () => {
    const hub = experimentsHub([experimentOf([])], [])

    await expect(hub.choose('nope', 'A')).rejects.toThrow('No card nope.')
  })
})

describe('the rows of cards', () => {
  it('labels the cards of a test with its day, its part and its change', async () => {
    await openCanvas(
      [experimentOf([doneTest('t-1')])],
      [cardOf('c-1', { kind: 'progress', data: { testId: 't-1' } }, { x: 330, y: 100 })]
    )

    expect(screen.getByText(/^Dec \d+ · part \d+ · .+ prompt, 1 edit$/)).toBeTruthy()
  })
})

describe('finishing the session', () => {
  it('closes the experiment from the button in the band and leads to its final report', async () => {
    const hub = await openCanvas(
      [experimentOf([doneTest('t-1')])],
      [
        cardOf('c-end', {
          kind: 'conclusion',
          data: { headline: 'Kept: today’s prompt', text: 'Why.', testIds: ['t-1'] }
        })
      ]
    )

    fireEvent.click(screen.getByRole('button', { name: 'Finish session' }))

    expect(await screen.findByRole('region', { name: 'Outcome' })).toBeTruthy()
    expect(hub.close).toHaveBeenCalledWith('e-1')
    expect(hub.stored[0]?.state).toBe('closed')
  })

  it('keeps the canvas, says why and lets the author try again when the hub refuses', async () => {
    const hub = await openCanvas([experimentOf([])])
    hub.close.mockRejectedValueOnce(new Error('Experiment e-1 is already closed.'))

    fireEvent.click(screen.getByRole('button', { name: 'Finish session' }))

    expect(await screen.findByText('Experiment e-1 is already closed.')).toBeTruthy()
    expect(screen.getByRole('region', { name: 'Canvas' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Finish session' }))
    expect(await screen.findByRole('region', { name: 'Outcome' })).toBeTruthy()
  })

  it('has no button once the experiment is closed, and the canvas of a closed experiment still reads', async () => {
    await openCanvas(
      [experimentOf([], { state: 'closed' })],
      [cardOf('c-1', { kind: 'requirements', data: { items: [{ text: 'A requirement' }] } })]
    )

    expect(screen.queryByRole('button', { name: 'Finish session' })).toBeNull()
    expect(screen.getByText('A requirement')).toBeTruthy()
  })
})
