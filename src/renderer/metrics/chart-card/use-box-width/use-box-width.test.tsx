// @vitest-environment happy-dom
import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useBoxWidth } from './use-box-width'

/** The last observer's callback, and whether an observer was made at all. */
let resized: ResizeObserverCallback | undefined

/** Stands in for the browser's observer, which the test environment never fires. */
class FakeResizeObserver {
  constructor(callback: ResizeObserverCallback) {
    resized = callback
  }
  observe() {}
  disconnect() {}
}

/** Shows the width the hook measured; `attached` says whether its box is on the page. */
function Measured({ attached }: { attached: boolean }) {
  const [ref, width] = useBoxWidth<HTMLDivElement>()
  return <div ref={attached ? ref : undefined}>{width ?? 'none'}</div>
}

beforeEach(() => {
  resized = undefined
  vi.stubGlobal('ResizeObserver', FakeResizeObserver)
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('useBoxWidth', () => {
  it('watches nothing when its box is not on the page', () => {
    render(<Measured attached={false} />)
    expect(resized).toBeUndefined()
    expect(screen.getByText('none')).toBeTruthy()
  })

  it('keeps the width it has when a resize reports no box, and takes the whole pixels of the next one', async () => {
    render(<Measured attached />)
    await act(async () => {
      resized?.([], {} as ResizeObserver)
      await new Promise((resolve) => requestAnimationFrame(resolve))
    })
    expect(screen.getByText('none')).toBeTruthy()
    await act(async () => {
      resized?.([{ contentRect: { width: 640.7 } } as ResizeObserverEntry], {} as ResizeObserver)
      await new Promise((resolve) => requestAnimationFrame(resolve))
    })
    expect(screen.getByText('640')).toBeTruthy()
  })
})
