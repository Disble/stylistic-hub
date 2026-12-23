import type { MetricsHeaderProps } from '../metrics-header/metrics-header.types'
import type { PeriodRange } from '../period'

/** What a header's period and document stand for, and the props of the header that picks them. */
export interface PeriodFilter {
  range: PeriodRange
  /** The selected document; undefined for all of them. */
  documentKey: string | undefined
  header: Pick<MetricsHeaderProps, 'period' | 'onPeriod' | 'days' | 'onDay' | 'documentKey' | 'onDocument'>
}
