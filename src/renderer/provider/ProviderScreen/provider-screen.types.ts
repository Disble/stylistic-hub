/** What the AI provider screen needs from the app around it. */
export interface ProviderScreenProps {
  /** Opens the Workflow screen; without it the screen offers no link there. */
  onOpenWorkflow?: (() => void) | undefined
}
