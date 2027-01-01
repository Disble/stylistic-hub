import type { ReactNode } from 'react'
import type { LegendEntry } from '../../chart-card'

/** What the frame of an author chart holds: its heading and legend, and its plot or its empty sentence. */
export interface ChartFrameProps {
  /** The chart's title and the line that says how to read it; shown with the plot. */
  text: { title: string; how: string }
  caption: string
  legend: LegendEntry[]
  /** The height of the plot in pixels; applied with the plot. */
  height: number
  /** Whether the period has anything to draw. */
  hasData: boolean
  /** What the chart says in place of its plot when the period has nothing to draw. */
  emptyText: string
  children: ReactNode
}
