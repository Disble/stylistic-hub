// The worklet is built as its own file: the page's content security policy allows scripts from `self` only.
import workletUrl from './capture.worklet.js?worker&url'

/** Where the audio worklet's module is served from. */
export const WORKLET_URL = workletUrl

/** The sample rate of the audio the speech model takes: mono, 16 kHz. */
export const SAMPLE_RATE = 16_000

/** The name the worklet registers its processor under. */
export const PROCESSOR_NAME = 'voice-capture'

/** Scales a chunk's root mean square so ordinary speech (around 0.1) fills the level meter. */
export const LEVEL_GAIN = 6

/** How long stopping waits for the worklet's last samples before it goes on without them. */
export const FLUSH_TIMEOUT_MS = 250
