import { useState } from 'react'
import { DEFAULT_PERIOD, customRange, periodRange, type CustomDays, type Period } from '../period'
import type { PeriodFilter } from './use-period-filter.types'

/**
 * The period and document a header picks, and the range they stand for. Custom keeps the range shown until both
 * of its days are set, and asks for them again when they still are.
 */
export function usePeriodFilter(): PeriodFilter {
  const [period, setPeriod] = useState<Period>(DEFAULT_PERIOD)
  const [range, setRange] = useState(() => periodRange(DEFAULT_PERIOD, new Date()))
  const [days, setDays] = useState<CustomDays>({ from: '', to: '' })
  const [documentKey, setDocumentKey] = useState<string>()
  return {
    range,
    documentKey,
    header: {
      period,
      onPeriod: (next) => {
        setPeriod(next)
        const custom = next === 'Custom' ? customRange(days.from, days.to) : undefined
        if (next !== 'Custom') setRange(periodRange(next, new Date()))
        else if (custom) setRange(custom)
      },
      days,
      onDay: (which, value) => {
        const next = { ...days, [which]: value }
        setDays(next)
        const chosen = customRange(next.from, next.to)
        if (chosen) setRange(chosen)
      },
      documentKey,
      onDocument: setDocumentKey
    }
  }
}
