import { describe, expect, it } from 'vitest'
import { axisLabels, axisTop, chartBars, daysOf, tallest } from './metrics-chart.helpers'

/** The figures of one day of the record. */
const DAY = {
  inputTokens: 100,
  cacheReadTokens: 200,
  outputTokens: 30,
  cost: 1.5,
  inputCost: 1,
  cacheReadCost: 0.4,
  outputCost: 0.1
}

describe('daysOf', () => {
  it('lists every day of a bounded period, empty where the record has no request', () => {
    const days = daysOf([{ day: '2026-12-02', ...DAY }], {
      from: '2026-12-01T00:00:00.000Z',
      to: '2026-12-04T00:00:00.000Z'
    })
    expect(days.map((d) => d.day)).toEqual(['2026-12-01', '2026-12-02', '2026-12-03'])
    expect(days.map((d) => d.cost)).toEqual([0, 1.5, 0])
  })

  it('runs from the first day of the record to the last when the period has no bounds', () => {
    const days = daysOf(
      [
        { day: '2026-12-01', ...DAY },
        { day: '2026-12-03', ...DAY }
      ],
      {}
    )
    expect(days.map((d) => d.day)).toEqual(['2026-12-01', '2026-12-02', '2026-12-03'])
  })

  it('is empty for a record with no request and no bounds', () => {
    expect(daysOf([], {})).toEqual([])
  })
})

describe('chartBars', () => {
  const days = [{ day: '2026-12-02', ...DAY }]

  it('stacks input, cache read and output for tokens, labelled by the day', () => {
    const [bar] = chartBars(days, 'tokens')
    expect(bar?.xAxisPoint).toBe('Dec 2')
    expect(bar?.chartData.map((p) => [p.legend, p.data])).toEqual([
      ['Input', 100],
      ['Input read from cache', 200],
      ['Output', 30]
    ])
  })

  it('stacks the cost of each kind of token, as for tokens', () => {
    const [bar] = chartBars(days, 'cost')
    expect(bar?.chartData.map((p) => [p.legend, p.data])).toEqual([
      ['Input', 1],
      ['Input read from cache', 0.4],
      ['Output', 0.1]
    ])
  })
})

describe('axisTop', () => {
  it('reaches the tallest bar in four round steps', () => {
    expect(axisTop(768_000)).toBe(800_000)
    expect(axisTop(2.6)).toBe(3)
    expect(axisTop(2.9)).toBe(3)
    expect(axisTop(3.2)).toBe(4)
    expect(axisTop(2.99)).toBe(3)
  })

  it('has a short axis for a chart with nothing in it', () => {
    expect(axisTop(0)).toBe(4)
  })
})

describe('tallest', () => {
  it('is the total of the tallest stack', () => {
    const bars = chartBars(
      [
        { day: '2026-12-02', ...DAY },
        {
          day: '2026-12-03',
          inputTokens: 1,
          cacheReadTokens: 1,
          outputTokens: 1,
          cost: 9,
          inputCost: 3,
          cacheReadCost: 3,
          outputCost: 3
        }
      ],
      'tokens'
    )
    expect(tallest(bars)).toBe(330)
    expect(tallest([])).toBe(0)
  })
})

describe('axisLabels', () => {
  it('names the first and last day and three in between', () => {
    const days = Array.from({ length: 30 }, (_, i) => ({
      day: `2026-11-${String(i + 1).padStart(2, '0')}`,
      ...DAY
    }))
    expect(axisLabels(chartBars(days, 'tokens'))).toEqual(['Nov 1', 'Nov 8', 'Nov 15', 'Nov 22', 'Nov 30'])
  })

  it('names each day once for a short period', () => {
    expect(axisLabels(chartBars([{ day: '2026-12-02', ...DAY }], 'tokens'))).toEqual(['Dec 2'])
  })
})
