/** Why voice input could not go on, each with its own message and next step. */
export type VoiceProblem =
  'no-microphone' | 'permission-denied' | 'download-failed' | 'transcription-failed' | 'no-speech'

/** Where voice input stands: the button's state and what the strip over the message box shows. */
export type VoicePhase =
  | { kind: 'idle' }
  /** The speech model is not on this computer: explains the one-time download and asks. */
  | { kind: 'offer'; totalBytes: number }
  | { kind: 'downloading'; receivedBytes: number; totalBytes: number }
  /** Just downloaded: the first load compiles the model for this computer's graphics card. */
  | { kind: 'preparing' }
  | { kind: 'recording' }
  | { kind: 'transcribing' }
  | {
      kind: 'error'
      problem: VoiceProblem
      /** Why a download failed, as the hub reported it. */ reason?: string | undefined
    }

/** What the composer takes. */
export interface UseVoiceInputOptions {
  /** Receives the transcript to put in the message box; never sent by voice input itself. */
  onTranscript: (text: string) => void
}

/** Voice input as the composer draws and drives it. */
export interface VoiceInput {
  phase: VoicePhase
  /** The loudness (0 to 1) of the last batches while recording, oldest first. */
  levels: number[]
  /** How long the recording has run. */
  elapsedMs: number
  /** The microphone button: starts a recording, or stops it and transcribes. */
  toggle: () => void
  /** Esc: throws a recording away, or closes the offer or the error. */
  cancel: () => void
  download: () => void
  cancelDownload: () => void
  dismiss: () => void
}
