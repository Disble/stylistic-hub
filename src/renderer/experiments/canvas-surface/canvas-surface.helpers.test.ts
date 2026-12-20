import { describe, expect, it } from 'vitest'
import { boundsOf, clampZoom, fitView, wheelFactor, zoomAt } from './canvas-surface.helpers'

describe('canvas surface helpers', () => {
  it('holds the zoom between a quarter and double', () => {
    expect([clampZoom(0.01), clampZoom(1), clampZoom(9)]).toEqual([0.25, 1, 2])
  })

  it('keeps the point under the pointer where it is while it zooms', () => {
    const view = { x: 100, y: 50, zoom: 1 }
    const point = { x: 300, y: 200 }

    const after = zoomAt(view, 2, point)

    // The canvas pixel under the pointer before: ((300 - 100) / 1, (200 - 50) / 1).
    expect((point.x - after.x) / after.zoom).toBe(200)
    expect((point.y - after.y) / after.zoom).toBe(150)
    expect(after.zoom).toBe(2)
  })

  it('does not move the view once the zoom is at its limit', () => {
    const view = { x: 10, y: 20, zoom: 2 }

    expect(zoomAt(view, 2, { x: 5, y: 5 })).toEqual(view)
  })

  it('fits the cards inside the window, centred, and never magnifies past their own size', () => {
    const big = fitView({ x: 0, y: 0, w: 2000, h: 1000 }, { w: 1100, h: 700 })
    const small = fitView({ x: 0, y: 0, w: 100, h: 100 }, { w: 1100, h: 700 })

    // Width decides: (1100 - 2 � 48) / 2000, and the cards then sit 48 px in from each side.
    expect(big.zoom).toBeCloseTo(0.502, 5)
    expect(big.x).toBeCloseTo(48, 5)
    expect(small.zoom).toBe(1)
    expect(small.x).toBe(500)
    expect(small.y).toBe(300)
  })

  it('fits cards that start away from the origin', () => {
    const view = fitView({ x: 400, y: 300, w: 200, h: 100 }, { w: 1000, h: 600 })

    expect(view.x + 400 * view.zoom).toBeCloseTo((1000 - 200 * view.zoom) / 2, 5)
  })

  it('covers every card with their bounds, and none with nothing', () => {
    const cards = [
      { x: 10, y: 20, w: 100, h: 50 },
      { x: 300, y: 0, w: 50, h: 200 }
    ]

    expect(boundsOf(cards)).toEqual({ x: 10, y: 0, w: 340, h: 200 })
    expect(boundsOf([])).toBeUndefined()
  })

  it('zooms in when the wheel turns up and out when it turns down', () => {
    expect(wheelFactor(-100)).toBeGreaterThan(1)
    expect(wheelFactor(100)).toBeLessThan(1)
    expect(wheelFactor(0)).toBe(1)
  })
})
