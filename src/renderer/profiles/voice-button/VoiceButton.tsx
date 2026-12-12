import { ToggleButton } from '@fluentui/react-components'
import { Mic20Regular, Stop20Filled } from '@fluentui/react-icons'
import { mergeClasses } from '@fluentui/react-components'
import { useStyles } from './voice-button.constants'
import type { VoiceButtonProps } from './voice-button.types'

/** The microphone button of the composer: a toggle that records, and stops and transcribes on the second press. */
export function VoiceButton({ phase, disabled, onToggle }: VoiceButtonProps) {
  const styles = useStyles()
  const recording = phase.kind === 'recording'
  const transcribing = phase.kind === 'transcribing'
  const label = recording
    ? 'Stop recording and transcribe'
    : transcribing
      ? 'Transcribing your recording'
      : 'Dictate to Pi with your voice'
  return (
    <ToggleButton
      appearance="subtle"
      className={mergeClasses(styles.button, recording && styles.recording)}
      icon={recording ? <Stop20Filled /> : <Mic20Regular />}
      checked={recording}
      aria-label={label}
      title={label}
      disabled={disabled || transcribing}
      onClick={onToggle}
    />
  )
}
