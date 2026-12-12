import type { LoginState } from '../login-state'

/** What the sign-in dialog needs. */
export interface LoginDialogProps {
  state: LoginState
  onAnswer(promptId: string, value: string): void
  onCancel(): void
  onClose(): void
}
