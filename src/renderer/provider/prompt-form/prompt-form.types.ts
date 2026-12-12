import type { LoginPrompt } from '../../../shared/login/login'

/** The question a sign-in flow waits on, and what to do with the answer. */
export interface PromptFormProps {
  promptId: string
  prompt: LoginPrompt
  onAnswer(promptId: string, value: string): void
}
