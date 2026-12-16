/** Asks to replace the models of single AI steps with one model for all of them. */
export interface ConfirmModelDialogProps {
  /** Display name of the model the writer picked. */
  model: string
  /** Titles of the AI steps that would change. */
  steps: string[]
  onKeep(): void
  onConfirm(): void
}
