import type { ReactNode } from 'react'

/** The header band of the Workflow screen. */
export interface WorkflowHeaderProps {
  /** The settings of every AI step (fast mode, the models summary), shown on the right once the pipeline is known. */
  children?: ReactNode
}
