/** What the breakdown table shows for one AI step. */
export interface BreakdownRow {
  id: string
  step: string
  model: string
  provider: string
}

/** The AI steps' rows and, when the screen can open the Workflow screen, the way there. */
export interface ModelBreakdownProps {
  rows: BreakdownRow[]
  onOpenWorkflow?: (() => void) | undefined
}
