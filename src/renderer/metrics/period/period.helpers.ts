import { formatLocalDay } from '../format'
import { DAY_MS, PERIOD_DAYS } from './period.constants'
import type { Period, PeriodRange } from './period.types'

/** The range a period covers at `now`: whole days of this computer's clock ending with today, or no bounds for All and Custom. */
export function periodRange(period: Period, now: Date): PeriodRange {
  const days = PERIOD_DAYS[period]
  if (!days) return {}
  const [year, month, day] = [now.getFullYear(), now.getMonth(), now.getDate()]
  return {
    from: new Date(year, month, day + 1 - days).toISOString(),
    to: new Date(year, month, day + 1).toISOString()
  }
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

/** What a range is compared with, in words: the day before, or as many days before; nothing for the whole record. */
export function comparedWith(range: PeriodRange): string | undefined {
  const length = rangeDays(range)
  return length ? (length === 1 ? 'day before' : `${length} days before`) : undefined
}

/** The computer's midnight that starts a day written `YYYY-MM-DD`; nothing for any other text or a day that does not exist. */
function startOfDay(day: string): Date | undefined {
  const [, year, month, date] = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day) ?? []
  if (!year) return undefined
  const start = new Date(Number(year), Number(month) - 1, Number(date))
  return start.getMonth() === Number(month) - 1 && start.getDate() === Number(date) ? start : undefined
}

/**
 * The range from the first day to the last day (both `YYYY-MM-DD`, the last one included) the author chose, in the
 * computer's own days; the API excludes its end, so the range ends at the midnight after the last day. Nothing until
 * both days are set and in order.
 */
export function customRange(firstDay: string, lastDay: string): PeriodRange | undefined {
  const from = startOfDay(firstDay)
  const last = startOfDay(lastDay)
  if (!from || !last || last < from) return undefined
  return {
    from: from.toISOString(),
    to: new Date(last.getFullYear(), last.getMonth(), last.getDate() + 1).toISOString()
  }
}

/**
 * How a range is named on a filter chip: `Last 7 days` or `Last 30 days` when it is what that period covers at
 * `now`, else its first and last day (the computer's), or `All time` when it has no bounds.
 */
export function periodLabel(range: PeriodRange, now: Date): string {
  const named = (Object.entries(PERIOD_DAYS) as [Period, number][]).find(([period]) => {
    const covered = periodRange(period, now)
    return covered.from === range.from && covered.to === range.to
  })
  if (named) return `Last ${named[1]} days`
  if (!range.from || !range.to) return 'All time'
  return `${formatLocalDay(range.from)} – ${formatLocalDay(new Date(Date.parse(range.to) - 1).toISOString())}`
}
