/** What starting a recording takes. */
export interface VoiceCaptureOptions {
  /** Called with the loudness (0 to 1) of each batch of samples as it arrives. */
  onLevel: (level: number) => void
}

/** A microphone recording in progress. */
export interface VoiceCapture {
  /** Ends the recording and resolves with everything said as 16 kHz mono samples. */
  stop(): Promise<Float32Array>
  /** Ends the recording and throws it away. */
  cancel(): void
}
