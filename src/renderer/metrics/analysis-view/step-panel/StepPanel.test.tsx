// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { analysisDetail } from '../analysis-view.fixtures'
import { stepsOf } from '../analysis-view.helpers'
import { StepPanel } from './StepPanel'

/** The steps of the invented analysis. */
const STEPS = stepsOf(analysisDetail())

/** The steps the tests open, by name. */
const [LOAD_PROFILE, STATIC_CHECK, INSTRUCTIONS, CORRECTION, SAVE] = STEPS

beforeAll(() => {
  Object.defineProperty(Element.prototype, 'animate', { value: undefined, configurable: true })
})
afterEach(cleanup)

/** Shows the panel of `step` on its tab `name`. */
function show(step = CORRECTION!, name = 'Suggestions') {
  render(<StepPanel step={step} steps={STEPS} />)
  fireEvent.click(screen.getByRole('tab', { name }))
  return screen.getByRole('region', { name: 'Selected step' })
}

describe('the suggestions of a step', () => {
  it('lists for the correction only the suggestions the model wrote', () => {
    const cards = within(show()).getAllByRole('listitem')
    expect(cards).toHaveLength(3)
    expect(cards.map((card) => card.textContent)).not.toContain(
      expect.stringContaining('Revisar el registro')
    )
  })

  it('lists for the save every suggestion of its part, with its decision', () => {
    const cards = within(show(SAVE, 'Suggestions')).getAllByRole('listitem')
    expect(cards.map((card) => card.textContent)).toEqual([
      'ErrorAcceptedHabían muchas razones → Había muchas razonesHaber impersonal va en singular.',
      'ImprovementRejectedComenzó a empezar a caminar → Empezó a caminarRedundancia.',
      'VariantPendingEl día de hoy → HoyForma más breve; ambas son válidas.',
      'No casePendingRevisar el registro de este párrafo.',
      'ErrorAccepteda → bc'
    ])
  })

  it('lists for the instructions the suggestions of their answer, with no decision and the line that says where they went', () => {
    const panel = show(INSTRUCTIONS)
    expect(within(panel).getByText('Passed to the correction; never shown to the author.')).toBeTruthy()
    expect(
      within(panel)
        .getAllByRole('listitem')
        .map((card) => card.textContent)
    ).toEqual([
      'ErrorHabían muchas razones → Había muchas razonesHaber impersonal va en singular.',
      'styleRevisar el registro de este párrafo.'
    ])
    expect(within(panel).queryByText('Pending')).toBeNull()
  })

  it('says the instructions produced none when the answer has none or does not parse', () => {
    const detail = analysisDetail()
    detail.spans[2]!.output = 'not json'
    const [, , broken] = stepsOf(detail)
    const panel = show(broken!)
    expect(within(panel).getByText('This call produced no suggestions.')).toBeTruthy()
    expect(within(panel).queryByText(/never shown/)).toBeNull()
  })
})

describe('the blocks', () => {
  it.each(['Details', 'Input', 'Output', 'Suggestions'])(
    'keeps what the %s tab shows inside the card: the tab scrolls, never past the border',
    (tab) => {
      const content = within(show(SAVE, tab)).getByRole('tabpanel')
      expect(getComputedStyle(content).overflowY).toBe('auto')
      expect(getComputedStyle(content).minHeight).toBe('0')
      expect(getComputedStyle(content).flexShrink).toBe('1')
      // Its scroll bar sits in the card's padding, at the edge, with the same room kept on the left, so the text
      // keeps the same margin on both sides: 5 px of padding and 15 px of scroll bar room, the card's 20 px.
      const style = getComputedStyle(content)
      expect([style.marginLeft, style.marginRight]).toEqual(['-20px', '-20px'])
      expect([style.paddingLeft, style.paddingRight]).toEqual(['5px', '5px'])
      expect(style.getPropertyValue('scrollbar-gutter')).toBe('stable both-edges')
    }
  )

  it('share the height the panel has: each can shrink, down to a least height, and scrolls inside itself', () => {
    const panel = show(CORRECTION, 'Output')
    const block = panel.querySelector('pre')!.parentElement!
    expect(getComputedStyle(block).flexShrink).toBe('1')
    expect(getComputedStyle(block).flexGrow).toBe('1')
    expect(getComputedStyle(block).maxHeight).toBe('max-content')
    expect(getComputedStyle(block).minHeight).toBe('150px')
    expect(getComputedStyle(panel.querySelector('pre')!).overflow).toBe('auto')
  })

  it('make the panel at least as tall as its blocks need, so a short window scrolls the page', () => {
    expect(show(INSTRUCTIONS, 'Input').style.minHeight).toBe('624px')
    cleanup()
    expect(show(INSTRUCTIONS, 'Details').style.minHeight).toBe('')
  })

  it('shows a JSON text indented by default and as recorded on Raw, and no toggle for other text', () => {
    const panel = show(INSTRUCTIONS, 'Output')
    expect(panel.querySelector('pre')!.textContent).toContain('\n  "suggestions": [\n    {\n      "type"')
    const format = within(panel).getByRole('group', { name: 'Format of Answer' })
    expect(within(format).getByRole('button', { name: 'Pretty', pressed: true })).toBeTruthy()

    fireEvent.click(within(format).getByRole('button', { name: 'Raw' }))

    expect(panel.querySelector('pre')!.textContent).toBe(INSTRUCTIONS!.span.output)
    expect(within(format).getByRole('button', { name: 'Raw', pressed: true })).toBeTruthy()

    cleanup()
    const plain = show(STATIC_CHECK, 'Input')
    expect(within(plain).queryByRole('group')).toBeNull()
  })

  it('gives the findings of the static check the same toggle', () => {
    const panel = show(INSTRUCTIONS, 'Input')
    expect(within(panel).getByRole('group', { name: 'Format of Static check findings' })).toBeTruthy()
    expect(within(panel).queryByRole('group', { name: 'Format of System prompt' })).toBeNull()
  })

  it('has a quiet block when the step recorded text of no kind', () => {
    const panel = show(LOAD_PROFILE, 'Output')
    expect(within(panel).queryByRole('group')).toBeNull()
  })
})

describe('the header of a block', () => {
  it('keeps the title on one line and gives the note a tooltip with its full text, cut with an ellipsis if short of room', () => {
    const panel = show(INSTRUCTIONS, 'Input')
    const note = within(panel).getByText('from the step before')
    expect(note.getAttribute('title')).toBe('from the step before')
    const title = within(panel).getByText('Static check findings')
    expect(getComputedStyle(title).whiteSpace).toBe('nowrap')
    expect(getComputedStyle(note).textOverflow).toBe('ellipsis')
    expect(getComputedStyle(note).whiteSpace).toBe('nowrap')
  })
})

describe('copying a block', () => {
  const writeText = vi.fn(async () => undefined)
  beforeEach(() => {
    vi.useFakeTimers()
    writeText.mockClear()
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
  })
  afterEach(() => vi.useRealTimers())

  it('copies the text as shown, pretty or raw, and says it was copied for a moment', async () => {
    const panel = show(INSTRUCTIONS, 'Output')
    const shown = panel.querySelector('pre')!.textContent

    await act(async () => fireEvent.click(within(panel).getByRole('button', { name: 'Copy' })))

    expect(writeText).toHaveBeenLastCalledWith(shown)
    expect(within(panel).getByRole('button', { name: 'Copied' })).toBeTruthy()
    expect(document.querySelector('[role="tooltip"]')?.textContent).toBe('Copied to the clipboard')
    act(() => void vi.advanceTimersByTime(2000))
    expect(within(panel).getByRole('button', { name: 'Copy' })).toBeTruthy()
    expect(document.querySelector('[role="tooltip"]')).toBeNull()

    fireEvent.click(within(panel).getByRole('button', { name: 'Raw' }))
    await act(async () => fireEvent.click(within(panel).getByRole('button', { name: 'Copy' })))
    expect(writeText).toHaveBeenLastCalledWith(INSTRUCTIONS!.span.output)
  })

  it('does not say it copied when the clipboard refuses', async () => {
    writeText.mockRejectedValueOnce(new Error('denied'))
    const panel = show(INSTRUCTIONS, 'Output')

    await act(async () => fireEvent.click(within(panel).getByRole('button', { name: 'Copy' })))

    expect(within(panel).queryByRole('button', { name: 'Copied' })).toBeNull()
    expect(document.querySelector('[role="tooltip"]')).toBeNull()
  })
})

describe('finding text with Ctrl+F', () => {
  /** What the page paints, by highlight name, as the text of each range. */
  const painted = new Map<string, string[]>()
  const scrollBy = vi.fn()

  beforeEach(() => {
    painted.clear()
    scrollBy.mockClear()
    class FakeHighlight {
      ranges: Range[]
      constructor(...ranges: Range[]) {
        this.ranges = ranges
      }
    }
    vi.stubGlobal('Highlight', FakeHighlight)
    const highlights = {
      set: (name: string, highlight: FakeHighlight) =>
        painted.set(
          name,
          highlight.ranges.map((range) => range.toString())
        ),
      delete: (name: string) => painted.delete(name)
    }
    vi.stubGlobal('CSS', { highlights })
    Element.prototype.scrollBy = scrollBy
    Range.prototype.getBoundingClientRect = () => new DOMRect(0, 400, 10, 18)
  })
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  /** Opens the find box with Ctrl+F on the Output tab of the instructions step. */
  function find() {
    show(INSTRUCTIONS, 'Output')
    fireEvent.keyDown(document, { key: 'f', ctrlKey: true })
    return screen.getByRole('textbox', { name: 'Find in this text' })
  }
  const type = (box: HTMLElement, text: string) => fireEvent.change(box, { target: { value: text } })

  it('opens a find box on Ctrl+F, focused, and keeps the key from reaching anything else', () => {
    show(INSTRUCTIONS, 'Output')
    expect(screen.queryByRole('search')).toBeNull()

    const event = new KeyboardEvent('keydown', { key: 'F', ctrlKey: true, cancelable: true, bubbles: true })
    act(() => void document.dispatchEvent(event))

    expect(event.defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(screen.getByRole('textbox', { name: 'Find in this text' }))
  })

  it('ignores other keys', () => {
    show(INSTRUCTIONS, 'Output')
    fireEvent.keyDown(document, { key: 'f' })
    fireEvent.keyDown(document, { key: 'g', ctrlKey: true })
    fireEvent.keyDown(document, { key: 'f', ctrlKey: true, altKey: true })
    expect(screen.queryByRole('search')).toBeNull()
  })

  it('marks every match, ignoring case, and says which one it is at', () => {
    const box = find()

    type(box, 'HABÍAN')

    expect(painted.get('hub-find-matches')).toEqual(['Habían'])
    type(box, 'ar')
    expect(painted.get('hub-find-matches')!.length).toBeGreaterThan(1)
    expect(screen.getByRole('status').textContent).toBe(`1 of ${painted.get('hub-find-matches')!.length}`)
    expect(painted.get('hub-find-current')).toEqual(['ar'])
  })

  it('moves to the next match on Enter and the previous on Shift+Enter, wrapping, and scrolls to it', () => {
    const box = find()
    type(box, 'ar')
    const total = painted.get('hub-find-matches')!.length
    expect(scrollBy).toHaveBeenCalled()
    scrollBy.mockClear()

    fireEvent.keyDown(box, { key: 'Enter' })
    expect(screen.getByRole('status').textContent).toBe(`2 of ${total}`)
    expect(scrollBy).toHaveBeenCalled()
    fireEvent.keyDown(box, { key: 'Enter', shiftKey: true })
    fireEvent.keyDown(box, { key: 'Enter', shiftKey: true })
    expect(screen.getByRole('status').textContent).toBe(`${total} of ${total}`)
    fireEvent.click(screen.getByRole('button', { name: 'Next match' }))
    expect(screen.getByRole('status').textContent).toBe(`1 of ${total}`)
    fireEvent.click(screen.getByRole('button', { name: 'Previous match' }))
    expect(screen.getByRole('status').textContent).toBe(`${total} of ${total}`)
  })

  it('says when nothing matches, and does not move', () => {
    const box = find()
    type(box, 'zzzz')
    expect(screen.getByRole('status').textContent).toBe('No matches')
    expect(painted.get('hub-find-matches')).toEqual([])
    expect(painted.has('hub-find-current')).toBe(false)
    fireEvent.keyDown(box, { key: 'Enter' })
    expect(screen.getByRole('status').textContent).toBe('No matches')
  })

  it('closes on Escape and takes the marks off the page', () => {
    const box = find()
    type(box, 'ar')

    fireEvent.keyDown(box, { key: 'Escape' })

    expect(screen.queryByRole('search')).toBeNull()
    expect(painted.size).toBe(0)
    fireEvent.keyDown(document, { key: 'f', ctrlKey: true })
    expect((screen.getByRole('textbox', { name: 'Find in this text' }) as HTMLInputElement).value).toBe('')
  })

  it('closes with its button, and ignores other keys in the field', () => {
    const box = find()
    fireEvent.keyDown(box, { key: 'a' })
    expect(screen.getByRole('search')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Close find' }))
    expect(screen.queryByRole('search')).toBeNull()
  })

  it('follows the text when the format of a block changes', async () => {
    const box = find()
    type(box, '"type"')
    expect(painted.get('hub-find-matches')).toHaveLength(2)

    fireEvent.click(screen.getByRole('button', { name: 'Raw' }))

    await waitFor(() => expect(painted.get('hub-find-matches')).toHaveLength(2))
    type(box, '\n')
    expect(painted.get('hub-find-matches')!.length).toBe(0)
  })

  it('looks through the open tab only', async () => {
    const box = find()
    type(box, 'Habían')
    expect(painted.get('hub-find-matches')!.length).toBeGreaterThan(0)

    fireEvent.click(screen.getByRole('tab', { name: 'Details' }))

    await waitFor(() => expect(painted.get('hub-find-matches')).toEqual([]))
  })

  it('works on a browser that cannot highlight, with no marks and no failure', () => {
    vi.stubGlobal('CSS', {})
    const box = find()
    type(box, 'ar')
    expect(screen.getByRole('status').textContent).toMatch(/^1 of \d+$/)
  })
})
