// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import { ExperimentsScreen } from '../ExperimentsScreen/ExperimentsScreen'
import {
  cardOf,
  doneTest,
  experimentOf,
  experimentsHub
} from '../ExperimentsScreen/experiments-screen.fixtures'

beforeAll(() => {
  // happy-dom cancels Web Animations on unmount and reports it; Fluent skips motion without `animate`.
  Object.defineProperty(Element.prototype, 'animate', { value: undefined, configurable: true })
})
afterEach(cleanup)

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

/** A card the agent built, with the document it wrote; new for each test, as the hub keeps what the user does on it. */
const built = () =>
  cardOf('b-1', {
    kind: 'built',
    data: { title: 'Accepted lost', html: '<p>4 of 18</p><script>window.top.hub</script>' }
  })

describe('a card the agent built', () => {
  it('is drawn in the same frame as the prebuilt cards, badged, with its title in the header', async () => {
    await openCanvas(
      [experimentOf([doneTest('t-1')])],
      [built(), cardOf('c-2', { kind: 'progress', data: { testId: 't-1' } })]
    )

    const agents = within(screen.getByRole('region', { name: 'Accepted lost' }))
    const prebuilt = screen.getByRole('region', { name: 'Progress' })
    expect(agents.getByText('Built by your agent')).toBeTruthy()
    expect(within(prebuilt).getByText('Hub card')).toBeTruthy()
    expect(within(prebuilt).queryByText('Built by your agent')).toBeNull()
    expect(screen.getByRole('region', { name: 'Accepted lost' }).className).toBe(prebuilt.className)
  })

  it('shows its document in a frame with an empty sandbox, whose document opens with the policy', async () => {
    await openCanvas([experimentOf([])], [built()])

    const frame = within(screen.getByRole('region', { name: 'Accepted lost' })).getByTitle('Accepted lost')
    expect(frame.tagName).toBe('IFRAME')
    expect(frame.getAttribute('sandbox')).toBe('')
    expect(frame.hasAttribute('src')).toBe(false)
    expect(frame.hasAttribute('allow')).toBe(false)
    const document = frame.getAttribute('srcdoc') ?? ''
    expect(document).toContain("default-src 'none'; style-src 'unsafe-inline'; img-src data:")
    expect(document.indexOf('Content-Security-Policy')).toBeLessThan(document.indexOf('<p>4 of 18</p>'))
  })

  it('keeps hostile markup inside the frame’s own attribute: nothing of it lands in the hub’s page', async () => {
    await openCanvas(
      [experimentOf([])],
      [
        cardOf('b-1', {
          kind: 'built',
          data: { title: 'Odd', html: '"></iframe><script id="out">1</script><img id="out" src=x onerror=1>' }
        })
      ]
    )

    expect(document.querySelectorAll('iframe')).toHaveLength(1)
    expect(document.getElementById('out')).toBeNull()
  })
})

describe('a comment on a card', () => {
  it('opens a box under the card, sends what is written to the agent and closes', async () => {
    const { comment } = await openCanvas([experimentOf([])], [built()])

    fireEvent.click(screen.getByRole('button', { name: 'Comment on Accepted lost' }))
    const box = within(screen.getByRole('group', { name: 'Comment on Accepted lost' }))
    expect(box.getByText('Comment on Accepted lost')).toBeTruthy()
    expect(box.getByRole('button', { name: 'Send to agent' }).hasAttribute('disabled')).toBe(true)
    fireEvent.change(box.getByRole('textbox', { name: 'Comment' }), {
      target: { value: 'Which two more were lost here?' }
    })
    fireEvent.click(box.getByRole('button', { name: 'Send to agent' }))

    await waitFor(() => expect(comment).toHaveBeenCalledWith('b-1', 'Which two more were lost here?'))
    await waitFor(() => expect(screen.queryByRole('group', { name: 'Comment on Accepted lost' })).toBeNull())
  })

  it('works on a prebuilt card, shows the comment already sent and replaces it', async () => {
    const { comment } = await openCanvas(
      [experimentOf([])],
      [cardOf('c-1', { kind: 'choose_one', data: { question: 'Which?', options: ['A', 'B'] } }, { x: 0 })]
    )
    const open = () => fireEvent.click(screen.getByRole('button', { name: 'Comment on Choose one' }))

    open()
    fireEvent.change(screen.getByRole('textbox', { name: 'Comment' }), { target: { value: 'Add a C' } })
    fireEvent.click(screen.getByRole('button', { name: 'Send to agent' }))
    await waitFor(() => expect(comment).toHaveBeenCalledWith('c-1', 'Add a C'))
    await waitFor(() => expect(screen.queryByRole('group', { name: 'Comment on Choose one' })).toBeNull())
    open()
    await waitFor(() =>
      expect((screen.getByRole('textbox', { name: 'Comment' }) as HTMLInputElement).value).toBe('Add a C')
    )
    fireEvent.change(screen.getByRole('textbox', { name: 'Comment' }), { target: { value: 'Add a D' } })
    fireEvent.click(screen.getByRole('button', { name: 'Send to agent' }))

    await waitFor(() => expect(comment).toHaveBeenLastCalledWith('c-1', 'Add a D'))
  })

  it('sends nothing on Cancel, and says why the hub refused a comment', async () => {
    const { comment } = await openCanvas([experimentOf([])], [built()])

    fireEvent.click(screen.getByRole('button', { name: 'Comment on Accepted lost' }))
    fireEvent.change(screen.getByRole('textbox', { name: 'Comment' }), { target: { value: 'Draft' } })
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByRole('group', { name: 'Comment on Accepted lost' })).toBeNull()
    expect(comment).not.toHaveBeenCalled()

    comment.mockRejectedValueOnce(new Error('No card b-1.'))
    fireEvent.click(screen.getByRole('button', { name: 'Comment on Accepted lost' }))
    fireEvent.change(screen.getByRole('textbox', { name: 'Comment' }), { target: { value: 'Hi' } })
    fireEvent.click(screen.getByRole('button', { name: 'Send to agent' }))

    expect(await screen.findByText('No card b-1.')).toBeTruthy()
  })

  it('sends with Enter once something is written, never an empty one, and closes with Escape', async () => {
    const { comment } = await openCanvas([experimentOf([])], [built()])
    fireEvent.click(screen.getByRole('button', { name: 'Comment on Accepted lost' }))
    const input = screen.getByRole('textbox', { name: 'Comment' })

    fireEvent.keyDown(input, { key: 'Enter' })
    expect(comment).not.toHaveBeenCalled()
    fireEvent.change(input, { target: { value: '  Which parts?  ' } })
    fireEvent.keyDown(input, { key: 'Enter' })
    await waitFor(() => expect(comment).toHaveBeenCalledWith('b-1', 'Which parts?'))

    fireEvent.click(screen.getByRole('button', { name: 'Comment on Accepted lost' }))
    fireEvent.keyDown(screen.getByRole('textbox', { name: 'Comment' }), { key: 'Escape' })
    expect(screen.queryByRole('group', { name: 'Comment on Accepted lost' })).toBeNull()
  })
})
