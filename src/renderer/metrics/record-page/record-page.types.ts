import type { ReactNode } from 'react'
import type { MetricsHeaderProps } from '../metrics-header/metrics-header.types'

/** What a screen of the record gives its page: the header's props, why its read failed, and its content. */
export interface RecordPageProps extends MetricsHeaderProps {
  failure: string | undefined
  children: ReactNode
}
