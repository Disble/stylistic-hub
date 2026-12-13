import type { VoiceProblem } from './use-voice-input.types'

/** The message of a microphone that could not be opened: denied permission, or no microphone to open. */
export function problemOf(error: unknown): VoiceProblem {
  const name = error instanceof DOMException ? error.name : ''
  return name === 'NotAllowedError' || name === 'SecurityError' ? 'permission-denied' : 'no-microphone'
}

/** A recording's length as a clock: 0:07, 1:05. */
export function formatElapsed(ms: number): string {
  const seconds = Math.floor(ms / 1000)
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}
