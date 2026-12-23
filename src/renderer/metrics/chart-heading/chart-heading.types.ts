import type { ReactNode } from 'react'

/** What a chart's heading shows. */
export interface ChartHeadingProps {
  title: string
  /** The line under the title: what the period came to, and the period before. */
  caption: string
  /** A control at the right of the heading, such as the Tokens/Cost switch. */
  action?: ReactNode
}
