import type { VoicePhase } from '../use-voice-input'

/** What the microphone button takes. */
export interface VoiceButtonProps {
  phase: VoicePhase
  /** True while Pi is answering, when the message box is off too. */
  disabled: boolean
  onToggle: () => void
}
