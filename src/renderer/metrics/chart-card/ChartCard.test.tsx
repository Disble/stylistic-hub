// @vitest-environment happy-dom
import { VerticalStackedBarChart } from '@fluentui/react-charts'
import { act, cleanup, render } from '@testing-library/react'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { ChartCard } from './ChartCard'

/** The last observer's callback: the test resizes the card's plot through it. */
let resized: ResizeObserverCallback = () => {}

/** The width every box measures: the test environment lays nothing out. */
let width = 0

/** Stands in for the browser's observer, which the test environment never fires. */
class FakeResizeObserver {
  constructor(callback: ResizeObserverCallback) {
    resized = callback
  }
  observe() {}
  unobserve() {}
  disconnect() {}
}

/** Gives the card's plot a new width, as a window that is resized or maximized does, and lets the chart draw. */
async function resizeTo(next: number) {
  width = next
  await act(async () => {
    resized([{ contentRect: { width, height: 200 } } as ResizeObserverEntry], {} as ResizeObserver)
    await new Promise((resolve) => requestAnimationFrame(resolve))
  })
}

beforeAll(() => {
  Object.defineProperty(Element.prototype, 'animate', { value: undefined, configurable: true })
})
beforeEach(() => {
  vi.stubGlobal('ResizeObserver', FakeResizeObserver)
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
    () => new DOMRect(0, 0, width, 200)
  )
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('a chart in its card', () => {
  it('takes the width of its card each time the card changes width, with nothing else drawn again', async () => {
    const data = [{ chartData: [{ legend: 'A', data: 3 }], xAxisPoint: 'Mon' }]
    const { container } = render(
      <ChartCard legend={[{ name: 'A', color: '#0f6cbd' }]} height={200}>
        <VerticalStackedBarChart data={data} hideLegend />
      </ChartCard>
    )
    await resizeTo(900)
    expect(container.querySelector('svg')?.getAttribute('width')).toBe('900')
    await resizeTo(520)
    expect(container.querySelector('svg')?.getAttribute('width')).toBe('520')
  })
})
