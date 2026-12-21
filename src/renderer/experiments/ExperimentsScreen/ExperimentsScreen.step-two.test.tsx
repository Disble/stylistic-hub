// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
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

/** Every kind of card the agent can place, for a planned and a finished test. New for each test, as the hub keeps them. */
const cards = () => [
  cardOf('c-req', {
    kind: 'requirements',
    data: { items: [{ text: 'No lowercase after a dash', met: true }] }
  }),
  cardOf('c-plan', { kind: 'replay_plan', data: { testId: 't-1' } }, { x: 300, y: 0 }),
  cardOf('c-prog', { kind: 'progress', data: { testId: 't-1' } }, { x: 600, y: 0 }),
  cardOf('c-res', { kind: 'result', data: { testId: 't-2' } }, { x: 900, y: 0 }),
  cardOf(
    'c-text',
    { kind: 'text_before_now', data: { testId: 't-2', chunkId: 'c-1', part: 0 } },
    { x: 1200, y: 0 }
  ),
  cardOf(
    'c-built',
    { kind: 'built', data: { title: 'Accepted lost', html: '<p>4 of 18</p>' } },
    { x: 1500, y: 0 }
  ),
  cardOf(
    'c-choice',
    { kind: 'choose_one', data: { question: 'Which prompt?', options: ['Keep today’s', 'Go back'] } },
    { x: 1500, y: 250 }
  ),
  cardOf(
    'c-end',
    {
      kind: 'conclusion',
      data: { headline: 'Kept: today’s prompt', text: 'Fewer accepted lost.', testIds: ['t-1', 't-2'] }
    },
    { x: 1500, y: 500 }
  )
]

/** An experiment with one planned and one finished test. */
const mixed = () => experimentOf([testOf('t-1'), doneTest('t-2')])

/** Opens the first experiment of the list and waits for its tests step. */
async function open(...hubArgs: Parameters<typeof experimentsHub>) {
  const hub = experimentsHub(...hubArgs)
  render(<ExperimentsScreen />)
  await screen.findByRole('table', { name: 'Experiments' })
  fireEvent.click(screen.getByRole('button', { name: 'Open' }))
  await screen.findByRole('region', { name: 'Step 2: Tests' })
  return hub
}

/** The tests step. */
const step = () => within(screen.getByRole('region', { name: 'Step 2: Tests' }))

/** Switches the tests step to the view of a tab. */
function tabTo(name: 'List' | 'Canvas') {
  fireEvent.click(screen.getByRole('tab', { name }))
}

describe('step 2: the List and Canvas views', () => {
  it('opens on the accessible List tab and lists every test in its order and every card kind, with no Open canvas control', async () => {
    await open([mixed()], cards())

    expect(step().getByRole('tab', { name: 'List', selected: true })).toBeTruthy()
    expect(step().getByRole('tab', { name: 'Canvas', selected: false })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Open canvas' })).toBeNull()
    expect(screen.queryByRole('region', { name: 'Canvas' })).toBeNull()
    expect(
      step()
        .getAllByRole('region')
        .map((region) => region.getAttribute('aria-label'))
    ).toEqual([
      'Test 1',
      'Test 2',
      'Requirements',
      'Replay plan',
      'Progress',
      'Result',
      'Text before and now',
      'Accepted lost',
      'Choose one',
      'Conclusion'
    ])
    const planned = within(screen.getByRole('region', { name: 'Test 1' }))
    expect(planned.getByText('Planned')).toBeTruthy()
    expect(planned.getByRole('button', { name: 'Start test' })).toBeTruthy()
  })

  it('keeps the authored cards’ controls working in the list: a choice is stored and a comment is sent', async () => {
    const { choose, comment } = await open([mixed()], cards())

    const choice = within(screen.getByRole('region', { name: 'Choose one' }))
    fireEvent.click(choice.getByRole('button', { name: 'Go back' }))
    await waitFor(() => expect(choose).toHaveBeenCalledWith('c-choice', 'Go back'))
    expect(await choice.findByText('You chose: Go back')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Comment on Requirements' }))
    const box = within(screen.getByRole('group', { name: 'Comment on Requirements' }))
    fireEvent.change(box.getByRole('textbox', { name: 'Comment' }), {
      target: { value: 'Add one more' }
    })
    fireEvent.click(box.getByRole('button', { name: 'Send to agent' }))
    await waitFor(() => expect(comment).toHaveBeenCalledWith('c-req', 'Add one more'))
  })

  it('shows the same tests and cards on the Canvas tab at their stored places, with a canonical card for a test whose cards cannot start it', async () => {
    await open([mixed()], cards())

    tabTo('Canvas')
    const canvas = within(await screen.findByRole('region', { name: 'Canvas' }))
    const titles = canvas.getAllByRole('region').map((region) => region.getAttribute('aria-label'))

    expect(titles).toEqual([
      'Requirements',
      'Replay plan',
      'Progress',
      'Result',
      'Text before and now',
      'Accepted lost',
      'Choose one',
      'Conclusion',
      'Test 2'
    ])
    const place = screen.getByRole('region', { name: 'Choose one' }).parentElement as HTMLElement
    expect(place.style.left).toBe('1500px')
    expect(place.style.top).toBe('250px')
  })

  it('shows a test with no agent card as one display-only card on the canvas and sends no mutation for it', async () => {
    const { choose, comment, startTest } = await open([experimentOf([testOf('t-1')])])

    expect(
      within(screen.getByRole('region', { name: 'Test 1' })).getByRole('button', { name: 'Start test' })
    ).toBeTruthy()
    tabTo('Canvas')
    await screen.findByRole('region', { name: 'Canvas' })
    const fallback = within(screen.getByRole('region', { name: 'Test 1' }))

    expect(fallback.getByText(/Nothing is spent until you start it/)).toBeTruthy()
    expect(fallback.queryByRole('button', { name: /^Comment on / })).toBeNull()
    const place = screen.getByRole('region', { name: 'Test 1' }).parentElement as HTMLElement
    expect(place.style.left).toBe('0px')
    expect(place.style.top).toBe('0px')
    const start = fallback.getByRole('button', { name: 'Start test' })
    fireEvent.click(start)
    fireEvent.click(start)

    await waitFor(() => expect(startTest).toHaveBeenCalledOnce())
    expect(startTest).toHaveBeenCalledWith('t-1')
    expect(await fallback.findByText(/Running now/)).toBeTruthy()
    expect(choose).not.toHaveBeenCalled()
    expect(comment).not.toHaveBeenCalled()
  })

  it('places the canonical card of a test lacking a Replay plan below the stored cards, once per test', async () => {
    await open(
      [experimentOf([testOf('t-1'), doneTest('t-2')])],
      [cardOf('c-prog', { kind: 'progress', data: { testId: 't-1' } }, { x: 100, y: 50, w: 290, h: 200 })]
    )

    tabTo('Canvas')
    await screen.findByRole('region', { name: 'Canvas' })
    const first = screen.getByRole('region', { name: 'Test 1' }).parentElement as HTMLElement
    const second = screen.getByRole('region', { name: 'Test 2' }).parentElement as HTMLElement

    expect(first.style.left).toBe('100px')
    expect(first.style.top).toBe('274px')
    expect(second.style.left).toBe('100px')
    expect(second.style.top).toBe('458px')
    expect(screen.getByRole('region', { name: 'Progress' })).toBeTruthy()
  })

  it('keeps a canonical card with Start for a planned test whose only agent card about it is not a Replay plan', async () => {
    const { startTest } = await open(
      [experimentOf([testOf('t-1')])],
      [cardOf('c-prog', { kind: 'progress', data: { testId: 't-1' } }, { x: 300, y: 0 })]
    )

    tabTo('Canvas')
    await screen.findByRole('region', { name: 'Canvas' })
    expect(screen.getByRole('region', { name: 'Progress' })).toBeTruthy()
    const canonical = within(screen.getByRole('region', { name: 'Test 1' }))
    const start = canonical.getByRole('button', { name: 'Start test' })
    fireEvent.click(start)
    fireEvent.click(start)

    await waitFor(() => expect(startTest).toHaveBeenCalledOnce())
    expect(startTest).toHaveBeenCalledWith('t-1')
    expect(await canonical.findByText(/Running now/)).toBeTruthy()

    tabTo('List')
    expect(
      within(await screen.findByRole('region', { name: 'Test 1' })).getByText(/Running now/)
    ).toBeTruthy()
    tabTo('Canvas')
    await screen.findByRole('region', { name: 'Canvas' })
    expect(within(screen.getByRole('region', { name: 'Test 1' })).getByText(/Running now/)).toBeTruthy()
    expect(startTest).toHaveBeenCalledOnce()
  })

  it('keeps the same live state after toggling views and sends the author’s start once from the chosen view', async () => {
    const { startTest } = await open([mixed()], cards())

    tabTo('Canvas')
    await screen.findByRole('region', { name: 'Canvas' })
    const start = within(screen.getByRole('region', { name: 'Replay plan' })).getByRole('button', {
      name: 'Start test'
    })
    fireEvent.click(start)
    fireEvent.click(start)

    await waitFor(() => expect(startTest).toHaveBeenCalledOnce())
    expect(startTest).toHaveBeenCalledWith('t-1')
    expect(
      await within(screen.getByRole('region', { name: 'Progress' })).findByText(/Running now/)
    ).toBeTruthy()

    tabTo('List')
    const planned = within(await screen.findByRole('region', { name: 'Test 1' }))
    expect(await planned.findByText(/Running now/)).toBeTruthy()
    expect(screen.queryByRole('button', { name: /Start test|Starting/ })).toBeNull()

    tabTo('Canvas')
    expect(
      await within(screen.getByRole('region', { name: 'Progress' })).findByText(/Running now/)
    ).toBeTruthy()
    expect(startTest).toHaveBeenCalledOnce()
  })

  it('keeps a stored choice after toggling views', async () => {
    const { choose } = await open([mixed()], cards())

    const choice = within(screen.getByRole('region', { name: 'Choose one' }))
    fireEvent.click(choice.getByRole('button', { name: 'Go back' }))
    await waitFor(() => expect(choose).toHaveBeenCalledWith('c-choice', 'Go back'))
    expect(await choice.findByText('You chose: Go back')).toBeTruthy()

    tabTo('Canvas')
    await screen.findByRole('region', { name: 'Canvas' })
    const onCanvas = within(screen.getByRole('region', { name: 'Choose one' }))
    expect(onCanvas.getByText('You chose: Go back')).toBeTruthy()

    tabTo('List')
    expect(screen.getByRole('region', { name: 'Choose one' }).textContent).toContain('You chose: Go back')
  })

  it('shows the empty state in both views while the agent has planned nothing and placed no card', async () => {
    const writeText = vi.fn(async () => undefined)
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    await open([experimentOf([], { id: 'e-empty', name: 'Empty one' })])

    expect(screen.getByText('Waiting for your agent')).toBeTruthy()
    expect(screen.queryByRole('region', { name: 'Canvas' })).toBeNull()
    expect(step().getByRole('tab', { name: 'List', selected: true })).toBeTruthy()

    tabTo('Canvas')
    expect(await screen.findByText('Your agent shows its work here.')).toBeTruthy()
    expect(screen.queryByRole('region', { name: 'Choose one' })).toBeNull()

    tabTo('List')
    expect(screen.getByText('Waiting for your agent')).toBeTruthy()
    expect(screen.queryByRole('region', { name: 'Canvas' })).toBeNull()
    fireEvent.click(step().getByRole('button', { name: 'Copy message for your agent' }))
    await waitFor(() =>
      expect(writeText).toHaveBeenCalledWith('Work on the experiment "Empty one" in Stylistic Hub.')
    )
  })

  it('shows a card the agent places and a test it plans while the List stays selected with no test running', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] })
    const { cards: placed, stored } = await open([experimentOf([], { id: 'e-1' })])
    expect(step().getByRole('tab', { name: 'List', selected: true })).toBeTruthy()
    expect(screen.getByText('Waiting for your agent')).toBeTruthy()

    stored[0]!.tests.push(testOf('t-1'))
    await act(async () => void (await vi.advanceTimersByTimeAsync(POLL_MS)))
    expect(await screen.findByRole('region', { name: 'Test 1' })).toBeTruthy()
    expect(screen.queryByText('Waiting for your agent')).toBeNull()

    placed.push(
      cardOf('c-end', {
        kind: 'conclusion',
        data: { headline: 'Kept it', text: 'Why.', testIds: ['t-1'] }
      })
    )
    await act(async () => void (await vi.advanceTimersByTimeAsync(POLL_MS)))
    expect(await screen.findByRole('region', { name: 'Conclusion' })).toBeTruthy()
    expect(step().getByRole('tab', { name: 'List', selected: true })).toBeTruthy()
    expect(screen.queryByRole('region', { name: 'Canvas' })).toBeNull()
  })

  it('keeps the Results path working without ever opening the Canvas tab', async () => {
    await open([experimentOf([doneTest('t-1')])])
    const results = within(screen.getByRole('region', { name: 'Step 3: Results' }))

    expect(await results.findByText('Results available')).toBeTruthy()
    expect(screen.queryByRole('region', { name: 'Canvas' })).toBeNull()
    fireEvent.click(await results.findByRole('button', { name: 'Test 1' }))

    expect(await screen.findByRole('region', { name: 'Verdict' })).toBeTruthy()
  })
})
