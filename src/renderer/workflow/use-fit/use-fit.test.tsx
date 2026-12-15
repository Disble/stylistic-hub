// @vitest-environment happy-dom
import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useFit } from './use-fit'
import type { Size } from './use-fit.types'

/** The test environment lays nothing out: these are the sizes the elements report. */
const sizes: Record<'stage' | 'drawing', Size> = {
  stage: { width: 0, height: 0 },
  drawing: { width: 1000, height: 500 }
}

/** Reports a change of size, as the browser does after a layout. */
let resized: () => void = () => undefined

/** Called when the hook stops watching. */
const disconnected = vi.fn<() => void>()

/** Stands in for the browser's observer, which the test environment never fires. */
class FakeResizeObserver {
  constructor(callback: () => void) {
    resized = callback
  }
  observe() {}
  unobserve() {}
  disconnect = disconnected
}

/** A fitted drawing with the hook's three elements. */
function Fitted() {
  const { stage, frame, drawing } = useFit()
  return (
    <div ref={stage} data-testid="stage">
      <div ref={frame} data-testid="frame">
        <div ref={drawing} data-testid="drawing" />
      </div>
    </div>
  )
}

/** Gives the stage a size and draws. */
function show(width: number, height: number) {
  sizes.stage = { width, height }
  return render(<Fitted />)
}

/** What the drawing is scaled to, and the size its frame takes. */
function fitted() {
  const { width, height } = screen.getByTestId('frame').style
  return { transform: screen.getByTestId('drawing').style.transform, width, height }
}

describe('useFit', () => {
  beforeEach(() => {
    vi.stubGlobal('ResizeObserver', FakeResizeObserver)
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
      () => new DOMRect(0, 0, sizes.stage.width, sizes.stage.height)
    )
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(() => sizes.drawing.width)
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(() => sizes.drawing.height)
  })

  afterEach(() => {
    cleanup()
    disconnected.mockClear()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('shrinks a drawing wider than its stage until it all fits', () => {
    show(800, 600)

    expect(fitted()).toEqual({ transform: 'scale(0.8)', width: '800px', height: '400px' })
  })

  it('enlarges a drawing to use the space left, up to its tighter side', () => {
    show(2000, 600)

    expect(fitted()).toEqual({ transform: 'scale(1.2)', width: '1200px', height: '600px' })
  })

  it('fits again when the window changes size', () => {
    show(800, 600)
    sizes.stage = { width: 1300, height: 900 }

    act(() => resized())

    expect(fitted().transform).toBe('scale(1.3)')
  })

  it('stops shrinking where the text stops being readable, and enlarging where cards look oversized', () => {
    show(300, 300)
    expect(fitted().transform).toBe('scale(0.7)')

    sizes.stage = { width: 5000, height: 5000 }
    act(() => resized())
    expect(fitted().transform).toBe('scale(1.5)')
  })

  it('stops watching once the screen is closed', () => {
    const { unmount } = show(800, 600)
    expect(disconnected).not.toHaveBeenCalled()

    unmount()

    expect(disconnected).toHaveBeenCalledOnce()
  })
})
