import type { ReactNode } from 'react'

/** One entry of a chart's legend. */
export interface LegendEntry {
  name: string
  color: string
  /** A square (the default) for bars, or a line with a dot for a line chart. */
  shape?: 'square' | 'line'
}

/** What a chart's card holds. */
export interface ChartCardProps {
  legend: LegendEntry[]
  /** A line under the chart that says how to read it. */
  how?: string | undefined
  /** The height of the chart in pixels: a chart fills the box it is in, and without a height takes its own. */
  height?: number | undefined
  /** More classes for the box the chart fills, such as a chart that sits nearer its legend. */
  plotClassName?: string | undefined
  children: ReactNode
}
