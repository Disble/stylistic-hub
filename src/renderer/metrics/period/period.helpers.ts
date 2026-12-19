import { formatDay } from '../format'
import { DAY_MS, PERIOD_DAYS } from './period.constants'
import type { Period, PeriodRange } from './period.types'

/** The range a period covers at `now`: whole UTC days ending with today, or no bounds for All and Custom. */
export function periodRange(period: Period, now: Date): PeriodRange {
  const days = PERIOD_DAYS[period]
  if (!days) return {}
  const to = Math.floor(now.getTime() / DAY_MS) * DAY_MS + DAY_MS
  return { from: new Date(to - days * DAY_MS).toISOString(), to: new Date(to).toISOString() }
}

/** The period of equal length just before `range`; nothing when `range` is not bounded on both sides. */
export function previousRange({ from, to }: PeriodRange): PeriodRange | undefined {
  if (!from || !to) return undefined
  const start = Date.parse(from)
  return { from: new Date(start - (Date.parse(to) - start)).toISOString(), to: from }
}

/** How many whole days a bounded range covers; undefined when it has no bounds. */
export function rangeDays({ from, to }: PeriodRange): number | undefined {
  return from && to ? Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS) : undefined
}

/**
 * The range from the first day to the last day (both `YYYY-MM-DD`, the last one included) the author chose; the API
 * excludes its end, so the range ends where the next day starts. Nothing until both days are set and in order.
 */
export function customRange(firstDay: string, lastDay: string): PeriodRange | undefined {
  const from = Date.parse(firstDay)
  const last = Date.parse(lastDay)
  if (Number.isNaN(from) || Number.isNaN(last) || last < from) return undefined
  return { from: new Date(from).toISOString(), to: new Date(last + DAY_MS).toISOString() }
}

/**
 * How a range is named on a filter chip: `Last 7 days` or `Last 30 days` when it is what that period covers at
 * `now`, else its first and last day, or `All time` when it has no bounds.
 */
export function periodLabel(range: PeriodRange, now: Date): string {
  const named = (Object.entries(PERIOD_DAYS) as [Period, number][]).find(([period]) => {
    const covered = periodRange(period, now)
    return covered.from === range.from && covered.to === range.to
  })
  if (named) return `Last ${named[1]} days`
  if (!range.from || !range.to) return 'All time'
  return `${formatDay(range.from)} – ${formatDay(new Date(Date.parse(range.to) - DAY_MS).toISOString())}`
}
